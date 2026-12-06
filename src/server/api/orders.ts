import pkg from "@prisma/client";
const { Prisma, OrderStatus } = pkg;

export { OrderStatus };
import { prisma } from "../db.ts";

// Servizio creazione ordine — chiamato dalle route Astro.

export interface OrderItemInput {
  productId?: number;
  ecigReference?: string | null;
  quantity: number;
}

export async function createOrder(
  userId: number,
  items: OrderItemInput[],
  status: "PENDING" | "CONFIRMED" = "PENDING",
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
  const byRef = new Map<string, typeof products[number]>(products.map((p) => [String(p.ecigReference ?? ''), p]));
  const byId = new Map<number, typeof products[number]>(products.map((p) => [p.id, p]));

  let total = Prisma.Decimal(0);
  for (const item of items) {
    const product = byRef.get(String(item.ecigReference ?? '')) || (item.productId !== undefined ? byId.get(item.productId) : null);
    if (!product) throw new Error(`Prodotto ${item.ecigReference ?? item.productId} non valido`);
    total = total.add(Prisma.Decimal(String(product.price)).mul(item.quantity));
  }

	const created = await prisma.order.create({ data: { userId, status: OrderStatus.PENDING as OrderStatus, total } });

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
}

export async function listOrders(userId: number, status?: OrderStatus) {
  return prisma.order.findMany({
    where: status ? { userId, status: (status as OrderStatus) } : { userId },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function confirmOrder(orderId: number, userId: number) {
  const order = await prisma.order.findFirst({ where: { id: orderId, userId, status: OrderStatus.PENDING as OrderStatus }, include: { items: true } });
  if (!order) throw new Error("Ordine non trovato o già confermato");

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { storeId: true, store: { select: { ecigId: true } } } });
  if (!user) throw new Error("Utente non trovato");

  const allItems = order.items.map(i => ({ ecigReference: i.productId, quantity: i.quantity }));

  // Ricontrolla giacenza (può essere cambiata dall'aggiunta al carrello).
  const products = await prisma.product.findMany({
    where: { OR: allItems.flatMap((i) => [i.ecigReference ? { ecigReference: i.ecigReference } : {}]).filter(Boolean) },
    include: { inventory: true, store: true },
  });
  const byRef = new Map<string, typeof products[number]>(products.map(p => [String(p.ecigReference ?? ''), p]));

  for (const item of allItems) {
    const product = byRef.get(String(item.ecigReference ?? ''));
    if (!product) throw new Error(`Prodotto ${item.ecigReference} non valido`);
    const invForStore = product.inventory?.find(inv => inv.ecigId === user.store?.ecigId);
    const available = (invForStore?.stock ?? 0) - item.quantity;
    if (available < 0) throw new Error(`Giacenza insufficiente per ${product.name}`);
  }

  const updated = await prisma.order.update({ where: { id: orderId }, data: { status: OrderStatus.PAID } });

  for (const item of allItems) {
    const product = byRef.get(String(item.ecigReference ?? ''));
    if (!product) throw new Error(`Prodotto ${item.ecigReference} non valido`);
    const invForStore = product.inventory?.find(inv => inv.ecigId === user.store?.ecigId);
    if (!invForStore) throw new Error(`Nessuna giacenza registrata per ${product.name}`);
    await prisma.storeInventory.updateMany({
      where: { productId: product.ecigReference!, ecigId: user.store!.ecigId! },
      data: { stock: { decrement: item.quantity } },
    });
  }

  return updated;
}

export async function updateOrder(orderId: number, userId: number, items: OrderItemInput[]) {
  if (!Array.isArray(items)) throw new Error("Nessun articolo");

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId, status: OrderStatus.PENDING as OrderStatus },
    include: { items: true },
  });
  if (!order) throw new Error("Ordine non trovato o già confermato");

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
  const byRef = new Map<string, typeof products[number]>(products.map((p) => [String(p.ecigReference ?? ''), p]));
  const byId = new Map<number, typeof products[number]>(products.map((p) => [p.id, p]));

  let total = Prisma.Decimal(0);
  for (const item of items) {
    const product = byRef.get(String(item.ecigReference ?? '')) || (item.productId !== undefined ? byId.get(item.productId) : null);
    if (!product) throw new Error(`Prodotto ${item.ecigReference ?? item.productId} non valido`);
    total = total.add(Prisma.Decimal(String(product.price)).mul(item.quantity));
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