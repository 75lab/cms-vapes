import { prisma } from "../db.ts";

// Servizi CRUD prodotti — chiamati direttamente dalle route Astro.
// Nessuno bridge HTTP: l'app Astro (Node adapter) parla al layer di servizio.

// Formatta un prezzo Prisma (Decimal) con due decimali: 12990 -> "12990.00".
export function formatPrice(price: unknown): string {
  const n = Number(price);
  return Number.isFinite(n) ? n.toFixed(2) : String(price);
}

export interface ProductInput {
  name: string;
  description?: string;
  price: number;
  stock?: number;
  imageUrl?: string;
  categoryId?: number | null;
  storeId?: number | null;
}

export async function listProducts(opts: {
  page?: number;
  limit?: number;
  categoryId?: number;
  where?: import("@prisma/client").Prisma.ProductWhereInput;
}) {
  const page = Math.max(1, opts.page ?? 1);
  const limit = Math.min(100, Math.max(1, opts.limit ?? 12));
  const where = {
    ...(opts.categoryId ? { categoryId: opts.categoryId } : {}),
    ...(opts.where ?? {}),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "desc" },
      include: { category: true, store: true, inventory: true },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getProduct(id: number) {
  return prisma.product.findUnique({ where: { id }, include: { category: true, store: true, inventory: true } });
}

export async function createProduct(input: ProductInput) {
  return prisma.product.create({
    data: {
      name: input.name,
      description: input.description,
      price: Number(input.price),
      defaultStock: Number(input.defaultStock ?? 0),
      imageUrl: input.imageUrl ?? null,
      categoryId: input.categoryId ? Number(input.categoryId) : null,
      storeId: input.storeId != null ? Number(input.storeId) : null,
    },
  });
}

export async function updateProduct(id: number, input: Partial<ProductInput>) {
  return prisma.product.update({
    where: { id },
    data: {
      name: input.name,
      description: input.description,
      price: input.price != null ? Number(input.price) : undefined,
      defaultStock: input.defaultStock != null ? Number(input.defaultStock) : undefined,
      imageUrl: input.imageUrl,
      categoryId: input.categoryId != null ? Number(input.categoryId) : undefined,
      storeId: input.storeId != null ? Number(input.storeId) : undefined,
    },
  });
}

export async function deleteProduct(id: number) {
  return prisma.product.delete({ where: { id } });
}

// --- Giacenza per-store (StoreInventory) ---

export async function setStock(productId: number, storeId: number, stock: number) {
  return prisma.storeInventory.upsert({
    where: { productId_storeId: { productId, storeId } },
    update: { stock },
    create: { productId, storeId, stock },
  });
}

export async function getStoreStock(productId: number, storeId: number): Promise<number> {
  const row = await prisma.storeInventory.findUnique({ where: { productId_storeId: { productId, storeId } } });
  return row?.stock ?? 0;
}

export async function deleteStock(productId: number, storeId: number) {
  await prisma.storeInventory.deleteMany({ where: { productId, storeId } });
}
