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

export type SortOption = "new" | "price-asc" | "price-desc";

const ORDER_BY: Record<SortOption, import("@prisma/client").Prisma.ProductOrderByWithRelationInput[]> = {
  new: [{ id: "desc" }],
  "price-asc": [{ price: "asc" }, { id: "desc" }],
  "price-desc": [{ price: "desc" }, { id: "desc" }],
};

export async function listProducts(opts: {
  page?: number;
  limit?: number;
  categoryId?: number;
  sort?: SortOption;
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
      orderBy: ORDER_BY[opts.sort ?? "new"],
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
  return prisma.product.findUnique({ where: { id }, include: { category: true, store: true, inventory: { include: { store: true } } } });
}

export async function getProductByRef(ref: string) {
  return prisma.product.findUnique({ where: { ecigReference: ref }, include: { category: true, store: true, inventory: { include: { store: true } } } });
}

export function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function productSlug(product: { ecigReference?: string | null; name: string }): string {
  return product.ecigReference || slugify(product.name);
}

export async function createProduct(input: ProductInput) {
  return prisma.product.create({
    data: {
      name: input.name,
      description: input.description,
      price: Number(input.price),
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

export async function setStock(ecigReference: string, ecigId: number, stock: number) {
  const product = await prisma.product.findFirst({ where: { ecigReference } });
  if (!product) return;

  const existing = await prisma.storeInventory.findFirst({ where: { productId: product.ecigReference!, ecigId } });
  if (existing) {
    await prisma.storeInventory.update({ where: { productId_ecigId: { productId: product.ecigReference!, ecigId } }, data: { stock } });
  } else {
    await prisma.storeInventory.create({ data: { productId: product.ecigReference!, ecigId, stock } });
  }
}

export async function getStoreStock(ecigReference: string, ecigId: number): Promise<number> {
  const product = await prisma.product.findFirst({ where: { ecigReference } });
  if (!product) return 0;

  const row = await prisma.storeInventory.findUnique({ where: { productId_ecigId: { productId: product.ecigReference!, ecigId } } });
  return row?.stock ?? 0;
}

export async function deleteStock(ecigReference: string, ecigId: number) {
  const product = await prisma.product.findFirst({ where: { ecigReference } });
  if (!product) return;

  await prisma.storeInventory.deleteMany({ where: { productId_ecigId: { productId: product.ecigReference!, ecigId } } });
}
