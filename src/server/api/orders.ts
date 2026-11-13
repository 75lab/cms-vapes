import { Prisma } from "@prisma/client";
import { prisma } from "../db.ts";

// Servizio creazione ordine — chiamato dalle route Astro.

export interface OrderItemInput {
  productId: number;
  quantity: number;
}

export async function createOrder(userId: number, items: OrderItemInput[]) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Nessun articolo");
  }

  // Ottieni lo store dell'utente (per controllare giacenze per-store).
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { storeId: true } });
  if (!user) throw new Error("Utente non trovato");

  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) } },
    include: { inventory: true },  // includi le giacenze per-store
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  // Totale calcolato con Decimal (evita errori float su Decimal(10,2)).
  let total = Prisma.Decimal(0);
  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product) throw new Error(`Prodotto ${item.productId} non valido`);
    // Controlla la giacenza: se esiste una voce per-store, usa quella; altrimenti defaultStock.
    const invForStore = product.inventory?.find((inv) => inv.storeId === user.storeId);
    const available = (invForStore?.stock ?? product.defaultStock) - item.quantity;
    if (available < 0) {
      throw new Error(`Giacenza insufficiente per ${product.name} (richiesti ${item.quantity}, disponibili ${invForStore?.stock ?? product.defaultStock})`);
    }
    total = total.add(Prisma.Decimal(String(product.price)).mul(item.quantity));
  }

  const created = await prisma.order.create({
    data: {
      userId,
      total,
      items: {
        create: items.map((item) => {
          const product = byId.get(item.productId)!;
          return { productId: item.productId, quantity: item.quantity, price: product.price };
        }),
      },
    },
  });

  // Decrementa le giacenze per-store (o defaultStock come fallback).
  for (const item of items) {
    const product = byId.get(item.productId)!;
    const invForStore = product.inventory?.find((inv) => inv.storeId === user.storeId);
    if (invForStore) {
      await prisma.storeInventory.updateMany({
        where: { productId: item.productId, storeId: user.storeId },
        data: { stock: { decrement: item.quantity } },
      });
    } else {
      await prisma.product.update({
        where: { id: item.productId },
        data: { defaultStock: { decrement: item.quantity } },
      });
    }
  }

  return created;
}

export async function listOrders(userId: number) {
  return prisma.order.findMany({
    where: { userId },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
  });
}
