import pkg from "@prisma/client";
const { Prisma, OrderStatus } = pkg;

export { OrderStatus };

// OrderStatus è esportato dal client solo come valore (const object): per le
// annotazioni di tipo si usa l'unione dei suoi literal.
type OrderStatusValue = (typeof OrderStatus)[keyof typeof OrderStatus];

import { randomInt } from "node:crypto";
import { prisma } from "../db.ts";

// Servizio ordini — chiamato dalle route Astro.
//
// Ciclo di vita (stato machine):
//   NEW      → carrello attivo: il cliente aggiunge/rimuove prodotti
//   PENDING  → prenotazione confermata dal cliente (negozio + data di ritiro);
//              da qui non c'è più un carrello attivo e l'ordine compare nella
//              sezione "PENDING" del profilo
//   PAID     → contabilizzato da un admin: giacenza decrementata e ordine
//              visibile nello storico ordini del cliente
//   SHIPPED / CANCELLED → stati finali gestibili a parte.

export interface OrderItemInput {
  productId?: number;
  ecigReference?: string | null;
  quantity: number;
}

/** Genera un codice pubblico a 12 cifre con cifra di controllo Luhn:
 *  numerico, casuale, verificabile e non riconducibile all'id dell'ordine. */
export function generatePublicCode(): string {
  const body = Array.from({ length: 11 }, () => randomInt(0, 10));
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const d = body[i];
    const doubled = d * 2;
    sum += i % 2 === 0 ? d : doubled > 9 ? doubled - 9 : doubled;
  }
  const check = (10 - (sum % 10)) % 10;
  return [...body, check].join("");
}

/** Crea l'ordine con un publicCode univoco: in caso di collisione (rarissima)
 *  rigenera e riprova fino a 5 volte. */
async function createOrderWithUniqueCode(data: Parameters<typeof prisma.order.create>[0]["data"]) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.order.create({ data: { ...data, publicCode: generatePublicCode() } });
    } catch (e: unknown) {
      const code = (e as { code?: string }).code;
      if (code !== "P2002") throw e; // violazione di unicità su publicCode → riprova
    }
  }
  throw new Error("Impossibile generare un codice univoco per l'ordine");
}

export interface ReservationOpts {
  storeId?: number | null;
  pickupDate?: Date | string | null;
}

function parsePickupDate(value: ReservationOpts["pickupDate"]): Date | null {
  if (value == null || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) throw new Error("Data di ritiro non valida");
  return d;
}

/** ecigId del negozio di ritiro dell'ordine (fallback: negozio dell'utente). */
async function pickupEcigId(storeId: number | null | undefined, userId: number): Promise<number | null> {
  if (storeId) {
    const store = await prisma.store.findUnique({ where: { id: storeId }, select: { ecigId: true } });
    if (store?.ecigId != null) return store.ecigId;
  }
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { store: { select: { ecigId: true } } } });
  return user?.store?.ecigId ?? null;
}

/** Carica i prodotti degli OrderItem indicizzati per ecigReference. */
async function loadOrderProducts(orderItems: { productId: string | null; quantity: number }[]) {
  const lines = orderItems.map(i => ({ ecigReference: i.productId, quantity: i.quantity }));
  const products = await prisma.product.findMany({
    where: { ecigReference: { in: lines.map(l => l.ecigReference).filter((r): r is string => Boolean(r)) } },
    include: { inventory: true },
  });
  const byRef = new Map<string, (typeof products)[number]>(products.map(p => [String(p.ecigReference ?? ''), p]));
  for (const line of lines) {
    if (!byRef.get(String(line.ecigReference ?? ''))) throw new Error(`Prodotto ${line.ecigReference} non valido`);
  }
  return { lines, byRef };
}

/** Verifica (senza decrementare) che la giacenza del negozio basti per l'ordine. */
function assertStock(
  byRef: Map<string, { name: string; inventory?: { ecigId: number; stock: number }[] | null }>,
  lines: { ecigReference: string | null; quantity: number }[],
  ecigId: number | null,
) {
  for (const line of lines) {
    const product = byRef.get(String(line.ecigReference ?? ''));
    if (!product) throw new Error(`Prodotto ${line.ecigReference} non valido`);
    const inv = product.inventory?.find(i => i.ecigId === ecigId);
    const available = (inv?.stock ?? 0) - line.quantity;
    if (available < 0) throw new Error(`Giacenza insufficiente per ${product.name}`);
  }
}

/** Crea un ordine. Default NEW (carrello attivo); "PENDING" crea direttamente
 *  una prenotazione confermata (fallback del tasto "Conferma prenotazione"
 *  quando il cliente non ha un carrello server-side). */
export async function createOrder(
  userId: number,
  items: OrderItemInput[],
  status: "NEW" | "PENDING" = "NEW",
  opts: ReservationOpts = {},
) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Nessun articolo");
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { storeId: true, store: { select: { ecigId: true } } } });
  if (!user) throw new Error("Utente non trovato");

  const products = await prisma.product.findMany({
    where: {
      OR: items.flatMap((i) => [
        i.ecigReference ? { ecigReference: i.ecigReference } : {},
        i.productId !== undefined && i.productId > 0 ? { id: i.productId } : {},
      ].filter(Boolean)),
    },
    include: { inventory: true, store: true },
  });
  const byRef = new Map<string, (typeof products)[number]>(products.map((p) => [String(p.ecigReference ?? ''), p]));
  const byId = new Map<number, (typeof products)[number]>(products.map((p) => [p.id, p]));

  let total = Prisma.Decimal(0);
  const resolved: { product: (typeof products)[number]; quantity: number }[] = [];
  for (const item of items) {
    const product = byRef.get(String(item.ecigReference ?? '')) || (item.productId !== undefined ? byId.get(item.productId) : null);
    if (!product) throw new Error(`Prodotto ${item.ecigReference ?? item.productId} non valido`);
    resolved.push({ product, quantity: item.quantity });
    total = total.add(Prisma.Decimal(String(product.price)).mul(item.quantity));
  }

  // Verifica la giacenza prima di salvare: NEW (carrello) → store di
  // appartenenza del cliente; PENDING (conferma diretta) → negozio di ritiro.
  // Account senza negozio (es. SUPERADMIN): la bozza del carrello NEW non viene
  // verificata qui (la giacenza è ricontrollata alla conferma); la conferma
  // diretta invece richiede un negozio di ritiro esplicito.
  const checkEcigId = status === "PENDING"
    ? await pickupEcigId(opts.storeId, userId)
    : user.store?.ecigId ?? null;
  if (checkEcigId == null) {
    if (status === "PENDING") throw new Error("Negozio di ritiro non specificato per questa prenotazione");
  } else {
    for (const { product, quantity } of resolved) {
      const inv = product.inventory?.find(i => i.ecigId === checkEcigId);
      if ((inv?.stock ?? 0) - quantity < 0) throw new Error(`Giacenza insufficiente per ${product.name}`);
    }
  }

  const orderStatus: OrderStatusValue = status === "PENDING"
    ? OrderStatus.PENDING as OrderStatusValue
    : OrderStatus.NEW as OrderStatusValue;

  const created = await createOrderWithUniqueCode({
    userId,
    status: orderStatus,
    total,
    storeId: opts.storeId ?? null,
    pickupDate: parsePickupDate(opts.pickupDate),
  });

  // Inserisce gli OrderItem via SQL grezzo (Prisma 7 WASM ha productId Int: bypassa la validazione).
  const itemRows = items.map(item => {
    const product = byRef.get(String(item.ecigReference ?? '')) || (item.productId !== undefined ? byId.get(item.productId) : null);
    if (!product || !product.ecigReference) throw new Error(`Prodotto ${item.ecigReference ?? item.productId} non valido`);
    const safeRef = product.ecigReference.replace(/'/g, "''");
    const safePrice = String(product.price).replace(/'/g, "''");
    return `(${created.id}, '${safeRef}', ${item.quantity}, ${safePrice})`;
  });

  if (itemRows.length) {
    await prisma.$executeRawUnsafe(`INSERT INTO OrderItem (orderId, productId, quantity, price) VALUES ${itemRows.join(', ')}`);
  }

  return created;
}

export async function listOrders(userId: number, status?: OrderStatusValue) {
  return prisma.order.findMany({
    where: status ? { userId, status: status as OrderStatusValue } : { userId },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
  });
}

/** Conferma della prenotazione da parte del cliente: NEW → PENDING e memorizza
 *  negozio + data di ritiro scelti nel riepilogo del carrello. */
export async function confirmReservation(orderId: number, userId: number, opts: ReservationOpts = {}) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId, status: OrderStatus.NEW as OrderStatusValue },
    include: { items: true },
  });
  if (!order) throw new Error("Carrello non trovato o già confermato");

  const ecigId = await pickupEcigId(opts.storeId ?? order.storeId, userId);
  if (ecigId == null) {
    throw new Error("Negozio di ritiro non specificato: indica un negozio per confermare la prenotazione");
  }
  const { lines, byRef } = await loadOrderProducts(order.items.map(i => ({ productId: i.productId, quantity: i.quantity })));
  assertStock(byRef as any, lines, ecigId);

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: OrderStatus.PENDING as OrderStatusValue,
      storeId: opts.storeId ?? order.storeId ?? null,
      pickupDate: opts.pickupDate !== undefined ? parsePickupDate(opts.pickupDate) : order.pickupDate,
    },
  });
  return updated;
}

/** Contabilizzazione da parte di un admin: PENDING → PAID.
 *  Decrementa la giacenza del negozio di ritiro (fallback: negozio dell'utente). */
export async function markOrderPaid(orderId: number) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, status: OrderStatus.PENDING as OrderStatusValue },
    include: { items: true, user: { select: { id: true, storeId: true, store: { select: { ecigId: true } } } } },
  });
  if (!order) throw new Error("Ordine non trovato o non più contabilizzabile");

  // Giacenza da decrementare: prima il negozio di ritiro dell'ordine, fallback
  // al negozio dell'utente (ordini storici senza storeId).
  let ecigId: number | null = null;
  if (order.storeId) {
    ecigId = (await prisma.store.findUnique({ where: { id: order.storeId }, select: { ecigId: true } }))?.ecigId ?? null;
  }
  if (ecigId == null) ecigId = order.user.store?.ecigId ?? null;

  const { lines, byRef } = await loadOrderProducts(order.items.map(i => ({ productId: i.productId, quantity: i.quantity })));
  assertStock(byRef as any, lines, ecigId);

  const updated = await prisma.order.update({ where: { id: orderId }, data: { status: OrderStatus.PAID as OrderStatusValue } });

  for (const line of lines) {
    const product = byRef.get(String(line.ecigReference ?? ''));
    if (!product) throw new Error(`Prodotto ${line.ecigReference} non valido`);
    const inv = product.inventory?.find(i => i.ecigId === ecigId);
    if (!inv) throw new Error(`Nessuna giacenza registrata per ${product.name}`);
    await prisma.storeInventory.updateMany({
      where: { productId: product.ecigReference!, ecigId: ecigId! },
      data: { stock: { decrement: line.quantity } },
    });
  }

  return updated;
}

// Transizioni di stato ammissibili da parte di un admin (state machine ordini).
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["PAID", "SHIPPED", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
};

/** Cambio stato generico da parte di un admin (sezione Prenotazioni).
 *  - PENDING → PAID: delega a markOrderPaid (decrementa la giacenza).
 *  - PENDING → SHIPPED: decreta la giacenza come il PAID (merito consegnato).
 *  - → CANCELLED: nessun movimento di giacenza (al PENDING non era mai stata decurtata). */
export async function setOrderStatus(orderId: number, newStatus: "PAID" | "SHIPPED" | "CANCELLED") {
  const order = await prisma.order.findFirst({
    where: { id: orderId },
    select: { id: true, status: true, storeId: true, userId: true, user: { select: { storeId: true, store: { select: { ecigId: true } } } }, items: { select: { productId: true, quantity: true } } },
  });
  if (!order) throw new Error("Ordine non trovato");

  const allowed = ALLOWED_TRANSITIONS[order.status as string] ?? [];
  if (!allowed.includes(newStatus)) {
    throw new Error(`Transizione non consentita: ${order.status} → ${newStatus}`);
  }

  // PAID da PENDING: usa il flusso con decremento giacenza già esistente.
  if (newStatus === "PAID" && order.status === "PENDING") {
    return markOrderPaid(orderId);
  }

  // SHIPPED da PENDING: la giacenza non è mai stata decurtata, ora tocca.
  if (newStatus === "SHIPPED" && order.status === "PENDING") {
    let ecigId: number | null = null;
    if (order.storeId) {
      ecigId = (await prisma.store.findUnique({ where: { id: order.storeId }, select: { ecigId: true } }))?.ecigId ?? null;
    }
    if (ecigId == null) ecigId = order.user?.store?.ecigId ?? null;

    const { lines, byRef } = await loadOrderProducts(order.items);
    assertStock(byRef as any, lines, ecigId);

    for (const line of lines) {
      const product = byRef.get(String(line.ecigReference ?? ""));
      const inv = product?.inventory?.find(i => i.ecigId === ecigId);
      if (!inv) throw new Error(`Nessuna giacenza registrata per ${product?.name ?? line.ecigReference}`);
      await prisma.storeInventory.updateMany({
        where: { productId: product!.ecigReference!, ecigId: ecigId! },
        data: { stock: { decrement: line.quantity } },
      });
    }
  }

  return prisma.order.update({ where: { id: orderId }, data: { status: newStatus as OrderStatusValue } });
}

export async function updateOrder(orderId: number, userId: number, items: OrderItemInput[]) {
  if (!Array.isArray(items)) throw new Error("Nessun articolo");

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId, status: OrderStatus.NEW as OrderStatusValue },
    include: { items: true },
  });
  if (!order) throw new Error("Carrello non trovato o non più modificabile");

  // Se il payload è vuoto: svuota l'ordine (elimina OrderItem + riga ordine).
  if (items.length === 0) {
    for (const oi of order.items) {
      await prisma.$executeRawUnsafe(`DELETE FROM OrderItem WHERE orderId = ${order.id} AND productId = '${oi.productId}'`);
    }
    await prisma.$executeRawUnsafe(`DELETE FROM \`Order\` WHERE id = ${order.id}`);
    return order;
  }

  const products = await prisma.product.findMany({
    where: { OR: items.flatMap((i) => [
      i.ecigReference ? { ecigReference: i.ecigReference } : {},
      i.productId !== undefined && i.productId > 0 ? { id: i.productId } : {},
    ].filter(Boolean)) },
    include: { inventory: true, store: true },
  });
  const byRef = new Map<string, (typeof products)[number]>(products.map((p) => [String(p.ecigReference ?? ''), p]));
  const byId = new Map<number, (typeof products)[number]>(products.map((p) => [p.id, p]));

  let total = Prisma.Decimal(0);
  // Giacenza per lo store di appartenenza del cliente: il payload è il carrello
  // completo (quantità cumulative), quindi la verifica è già cumulativa.
  const ecigId = await pickupEcigId(null, userId);
  for (const item of items) {
    const product = byRef.get(String(item.ecigReference ?? '')) || (item.productId !== undefined ? byId.get(item.productId) : null);
    if (!product) throw new Error(`Prodotto ${item.ecigReference ?? item.productId} non valido`);
    total = total.add(Prisma.Decimal(String(product.price)).mul(item.quantity));
    // Account senza negozio di riferimento: il carrello è una bozza, la giacenza
    // viene ricontrollata alla conferma.
    if (ecigId != null) {
      const inv = product.inventory?.find(i => i.ecigId === ecigId);
      if ((inv?.stock ?? 0) - item.quantity < 0) throw new Error(`Giacenza insufficiente per ${product.name}`);
    }
  }

  await prisma.order.update({ where: { id: orderId }, data: { total } });

  // Elimina gli OrderItem non più presenti nel payload ("prodotti riposti"),
  // così total e righe OrderItem restano allineati.
  const newRefs = new Set(items.map((i) => String(i.ecigReference ?? '')));
  for (const oi of order.items) {
    if (!newRefs.has(String(oi.productId))) {
      await prisma.$executeRawUnsafe(`DELETE FROM OrderItem WHERE orderId = ${order.id} AND productId = '${oi.productId}'`);
    }
  }

  // Aggiorna quantity/price per gli items presenti nel nuovo payload.
  const existingIds = new Set(order.items.map(i => i.productId));

  for (const item of items) {
    const product = byRef.get(String(item.ecigReference ?? '')) || (item.productId !== undefined ? byId.get(item.productId) : null);
    if (!product || !product.ecigReference) throw new Error(`Prodotto ${item.ecigReference ?? item.productId} non valido`);
    const safeRef = product.ecigReference.replace(/'/g, "''");

    if (existingIds.has(safeRef)) {
      await prisma.$executeRawUnsafe(`UPDATE OrderItem SET quantity = ${item.quantity}, price = ${product.price} WHERE orderId = ${order.id} AND productId = '${safeRef}'`);
    } else {
      const safePrice = String(product.price).replace(/'/g, "''");
      await prisma.$executeRawUnsafe(`INSERT INTO OrderItem (orderId, productId, quantity, price) VALUES (${order.id}, '${safeRef}', ${item.quantity}, ${safePrice})`);
    }
  }

  return order;
}