import { i as prisma } from "./db_BnmVzzAw.mjs";
// src/server/api/products.ts
function formatPrice(price) {
	const n = Number(price);
	return Number.isFinite(n) ? n.toFixed(2) : String(price);
}
async function listProducts(opts) {
	const page = Math.max(1, opts.page ?? 1);
	const limit = Math.min(100, Math.max(1, opts.limit ?? 12));
	const where = {
		...opts.categoryId ? { categoryId: opts.categoryId } : {},
		...opts.where ?? {}
	};
	const [products, total] = await Promise.all([prisma.product.findMany({
		where,
		skip: (page - 1) * limit,
		take: limit,
		orderBy: { id: "desc" },
		include: {
			category: true,
			store: true,
			inventory: true
		}
	}), prisma.product.count({ where })]);
	return {
		products,
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit)
		}
	};
}
async function getProduct(id) {
	return prisma.product.findUnique({
		where: { id },
		include: {
			category: true,
			store: true,
			inventory: { include: { store: true } }
		}
	});
}
async function getProductByRef(ref) {
	return prisma.product.findUnique({
		where: { ecigReference: ref },
		include: {
			category: true,
			store: true,
			inventory: { include: { store: true } }
		}
	});
}
function slugify(name) {
	return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
function productSlug(product) {
	return product.ecigReference || slugify(product.name);
}
async function createProduct(input) {
	return prisma.product.create({ data: {
		name: input.name,
		description: input.description,
		price: Number(input.price),
		imageUrl: input.imageUrl ?? null,
		categoryId: input.categoryId ? Number(input.categoryId) : null,
		storeId: input.storeId != null ? Number(input.storeId) : null
	} });
}
async function updateProduct(id, input) {
	return prisma.product.update({
		where: { id },
		data: {
			name: input.name,
			description: input.description,
			price: input.price != null ? Number(input.price) : void 0,
			imageUrl: input.imageUrl,
			categoryId: input.categoryId != null ? Number(input.categoryId) : void 0,
			storeId: input.storeId != null ? Number(input.storeId) : void 0
		}
	});
}
async function deleteProduct(id) {
	return prisma.product.delete({ where: { id } });
}
async function setStock(productId, ecigId, stock) {
	if (await prisma.storeInventory.findFirst({ where: {
		productId,
		ecigId
	} })) await prisma.storeInventory.update({
		where: {
			productId,
			ecigId
		},
		data: { stock }
	});
	else await prisma.storeInventory.create({ data: {
		productId,
		ecigId,
		stock
	} });
}
export { getProductByRef as a, setStock as c, getProduct as i, updateProduct as l, deleteProduct as n, listProducts as o, formatPrice as r, productSlug as s, createProduct as t };
