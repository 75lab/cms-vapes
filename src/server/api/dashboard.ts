// Servizi KPI dashboard superadmin — chiamati dalla pagina admin/index.astro.
// Il super admin vede tutti i punti de vendita, clienti e prodotti.

import pkg from "@prisma/client";
const { Prisma } = pkg;
import { prisma } from "../db.ts";

export interface DashboardKPI {
  stores: number;
  products: number;
  users: number;
  pendingOrders: number; // ordini in corso (PENDING)
  customersAwaitingApproval: number; // clienti USER non approvati
  salesLast30Days: string; // vendite ultimi 30 giorni (summa ordini PAID)
  salesTotal: string; // vendite totali (summa ordini PAID, tutte le date)
  lowStockProducts: { sku: string | null; name: string; ecigId: number | null; storeName: string | null; stock: number; price: string }[]; // prodotti sotto stock minimo
  recentOrders: { id: number; email: string; createdAt: Date; total: Prisma.Decimal; itemsCount: number }[]; // ultime prenotazioni in corso
}

// KPI per la dashboard superadmin (vede tutto).
export async function getDashboardKPI(): Promise<DashboardKPI> {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [stores, products, users, pendingOrders, customersAwaitingApproval] = await Promise.all([
    prisma.store.count(),
    prisma.product.count(),
    prisma.user.count({ where: { role: "USER" } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.user.count({ where: { role: "USER", status: "PENDING" } }),
  ]);

  // Vendite (ordini PAID) ultimi 30 giorni e totali (tutte le date).
  const [salesLast30, salesTotal] = await Promise.all([
    prisma.order.aggregate({ where: { status: "PAID", createdAt: { gte: thirtyDaysAgo } }, _sum: { total: true } }),
    prisma.order.aggregate({ where: { status: "PAID" }, _sum: { total: true } }),
  ]);

  // Prodotti sotto il stock minimo (notifica riordino) — usa giacenza per-store.
  const lowStockProducts = (await prisma.$queryRaw(Prisma.sql`
      SELECT
        si.ecigId,
        si.stock,
        p.sku,
        p.name AS productName,
        p.price,
        s.name AS storeName
      FROM StoreInventory si
      LEFT JOIN Product p ON p.ecigReference = si.productId
      LEFT JOIN Store s ON s.ecigId = si.ecigId
      WHERE si.stock <= 0
      ORDER BY si.stock ASC
      LIMIT 10
    `)) as any[];

  // Ultime prenotazioni in corso (PENDING) con articoli e prodotto.
  const recentOrders = await prisma.order.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true, user: { select: { email: true } }, createdAt: true, total: true, items: { select: { id: true } } },
  });

  return {
    stores,
    products,
    users,
    pendingOrders,
    customersAwaitingApproval,
    salesLast30Days: (salesLast30._sum.total ?? Prisma.Decimal(0)).toString(),
    salesTotal: (salesTotal._sum.total ?? Prisma.Decimal(0)).toString(),
    lowStockProducts: lowStockProducts.map((si) => ({ sku: si.sku, name: si.productName, ecigId: si.ecigId, storeName: si.storeName ?? null, stock: si.stock, price: si.price })),
    recentOrders: recentOrders.map((o) => ({ ...o, email: o.user.email, itemsCount: o.items.length })),
  };
}
