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

  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  // Totale calcolato con Decimal (evita errori float su Decimal(10,2)).
  let total = Prisma.Decimal(0);
  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product) throw new Error(`Prodotto ${item.productId} non valido`);
    if (product.stock < item.quantity) {
      throw new Error(`Stock insufficiente per ${product.name}`);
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

  for (const item of items) {
    await prisma.product.update({
      where: { id: item.productId },
      data: { stock: { decrement: item.quantity } },
    });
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
