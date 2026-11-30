import { i as prisma, n as getOrCreateCategoryId, r as getOrCreateSupplierId, t as getOrCreateBrandId } from "./db_BnmVzzAw.mjs";
import { Prisma } from "@prisma/client";
// src/server/api/ecig360.ts
var BASE = process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net";
var KEY = process.env.ECIG360_API_KEY ?? "";
var CHUNK = 100;
async function upsertCategory(name) {
	return getOrCreateCategoryId(name);
}
async function upsertBrand(name) {
	return getOrCreateBrandId(name);
}
async function upsertSupplier(name) {
	return getOrCreateSupplierId(name);
}
/** Recupera il catalogo ECIG360 di un negozio (ecigId). Crea/aggiorna prodotti e giacenze.
*  OPTIMIZATION: batch Prisma $transaction (riduce ~8k round-trip a poche transazioni).
*  DEBUG: restituisce un campo `debug` con URL, status e preview della risposta.
*/
async function fetchProducts(ecigId) {
	if (!KEY) throw new Error("ECIG360_API_KEY non configurata (aggiungere ECIG360_API_KEY nel file .env e riavviare il server).");
	const url = `${BASE}/collegamenti-esterni/snella/${ecigId}`;
	const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
	const status = res.status;
	let bodyPreview = "";
	try {
		bodyPreview = (await res.clone().text()).slice(0, 512);
	} catch {}
	if (!res.ok) throw new Error(`ECIG360 ${status}: ${bodyPreview}`);
	const json = await res.json();
	const articles = Array.isArray(json.articoli) ? json.articoli : Array.isArray(json?.data?.articoli) ? json.data.articoli : [];
	if (!articles.length) throw new Error("Formato risposta ECIG360 non valido (manca articoli, response: " + bodyPreview.slice(0, 512) + ")");
	const articoli = articles;
	let created = 0, updated = 0;
	const stores = await prisma.store.findMany({
		where: { ecigId: { gt: 0 } },
		select: {
			id: true,
			ecigId: true
		}
	});
	const refs = articoli.map((a) => String(a.reference ?? "").trim()).filter(Boolean);
	const existingMap = /* @__PURE__ */ new Map();
	if (refs.length) {
		const existing = await prisma.product.findMany({
			where: { ecigReference: { in: refs } },
			select: {
				id: true,
				ecigReference: true,
				categoryId: true,
				brandId: true
			}
		});
		for (const p of existing) existingMap.set(String(p.ecigReference ?? ""), {
			id: p.id,
			categoryId: p.categoryId ?? 0,
			brandId: p.brandId ?? 0
		});
	}
	const productCreates = [];
	const productUpdates = [];
	const invCreates = [];
	const invUpdates = [];
	const debugArticles = [];
	for (let i = 0; i < articoli.length; i++) {
		const a = articles[i];
		const ref = String(a.reference ?? "").trim();
		if (!ref) continue;
		const price = typeof a.price === "number" ? a.price : parseFloat(String(a.price)) ?? 0;
		const stock = a.giacenza != null && a.giacenza !== "" ? Number(a.giacenza) || 0 : 0;
		const catId = await upsertCategory(String(a.categoria ?? ""));
		const brandId = await upsertBrand(String(a.marca ?? ""));
		const supplierId = a.fornitore ? await upsertSupplier(String(a.fornitore)) : null;
		const ean = a.eans?.[0] ?? null;
		const ecigImageUrl = a.img_url ?? "";
		debugArticles.push({
			ref,
			name: a.name ?? "",
			ean,
			ecigImageUrl,
			stock
		});
		const existing = existingMap.get(ref);
		if (existing) {
			productUpdates.push({
				id: existing.id,
				name: a.name ?? "",
				price,
				categoryId: catId,
				brandId,
				supplierId,
				ean,
				ecigImageUrl
			});
			updated++;
			for (const s of stores) invUpdates.push({
				productId: existing.id,
				ecigId: s.ecigId ?? 0,
				stock
			});
		} else {
			productCreates.push({
				ecigReference: ref,
				name: a.name ?? "",
				price,
				categoryId: catId,
				brandId,
				supplierId,
				ean,
				ecigImageUrl
			});
			created++;
			for (const s of stores) invCreates.push({
				refIndex: productCreates.length - 1,
				ecigId: s.ecigId ?? 0,
				stock
			});
		}
	}
	let newIds = [];
	const mappedInvCreates = [];
	if (productCreates.length) {
		for (let i = 0; i < productCreates.length; i += CHUNK) {
			const chunkCreated = await prisma.$transaction(productCreates.slice(i, i + CHUNK).map((pc) => prisma.product.create({ data: {
				ecigReference: pc.ecigReference,
				name: pc.name,
				price: Prisma.Decimal(`${pc.price.toFixed(2)}`),
				categoryId: pc.categoryId ?? void 0,
				brandId: pc.brandId ?? void 0,
				supplierId: pc.supplierId ?? void 0,
				ean: pc.ean ?? void 0,
				ecigImageUrl: pc.ecigImageUrl || ""
			} })));
			newIds.push(...chunkCreated.map((p) => p.id));
		}
		for (const c of invCreates) {
			const prodId = newIds[c.refIndex];
			if (prodId && prodId > 0) mappedInvCreates.push({
				productId: prodId,
				ecigId: c.ecigId,
				stock: c.stock
			});
			else {
				const p = await prisma.product.findFirst({ where: { ecigReference: productCreates[c.refIndex].ecigReference } });
				if (p) mappedInvCreates.push({
					productId: p.id,
					ecigId: c.ecigId,
					stock: c.stock
				});
			}
		}
	}
	if (productUpdates.length) for (let i = 0; i < productUpdates.length; i += CHUNK) await prisma.$transaction(productUpdates.slice(i, i + CHUNK).map((pu) => prisma.product.update({
		where: { id: pu.id },
		data: {
			name: pu.name,
			price: Prisma.Decimal(`${pu.price.toFixed(2)}`),
			categoryId: pu.categoryId ?? void 0,
			brandId: pu.brandId ?? void 0,
			supplierId: pu.supplierId ?? void 0,
			ean: pu.ean ?? void 0,
			ecigImageUrl: pu.ecigImageUrl || ""
		}
	})));
	if (mappedInvCreates.length) for (let i = 0; i < mappedInvCreates.length; i += CHUNK) await prisma.$transaction(mappedInvCreates.slice(i, i + CHUNK).map((c) => prisma.storeInventory.create({ data: c })));
	if (invUpdates.length) for (let i = 0; i < invUpdates.length; i += CHUNK) {
		const chunk = invUpdates.slice(i, i + CHUNK);
		await prisma.$transaction(async (tx) => {
			for (const u of chunk) if (await tx.storeInventory.findFirst({ where: {
				productId: u.productId,
				ecigId: u.ecigId
			} })) await tx.storeInventory.update({
				where: { productId_ecigId: {
					productId: u.productId,
					ecigId: u.ecigId
				} },
				data: { stock: u.stock }
			});
			else await tx.storeInventory.create({ data: {
				productId: u.productId,
				ecigId: u.ecigId,
				stock: u.stock
			} });
		});
	}
	return {
		count: articles.length,
		created,
		updated,
		debug: {
			url,
			status,
			bodyPreview,
			articles: debugArticles
		}
	};
}
/** Aggiorna solo le giacenze (non crea prodotti). */
async function fetchStock(ecigId) {
	const url = `${BASE}/collegamenti-esterni/giacenze/${ecigId}`;
	const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
	if (!res.ok) throw new Error(`ECIG360 ${res.status}: ${await res.text()}`);
	const json = await res.json();
	const articles = Array.isArray(json.articoli) ? json.articoli : Array.isArray(json?.data?.articoli) ? json.data.articoli : [];
	if (!articles.length) throw new Error("Formato risposta ECIG360 non valido (manca articoli, response: " + JSON.stringify(json).slice(0, 512) + ")");
	const articoli = articles;
	let count = 0;
	const stores = await prisma.store.findMany({
		where: { ecigId: { gt: 0 } },
		select: {
			id: true,
			ecigId: true
		}
	});
	for (const a of articoli) {
		const ref = String(a.reference ?? "").trim();
		if (!ref) continue;
		const stock = typeof a.giacenza === "number" ? a.giacenza : 0;
		const product = await prisma.product.findFirst({ where: { ecigReference: ref } });
		if (!product) continue;
		for (const s of stores) {
			const eId = s.ecigId ?? 0;
			if (await prisma.storeInventory.findFirst({ where: {
				productId: product.id,
				ecigId: eId
			} })) await prisma.storeInventory.update({
				where: { productId_ecigId: {
					productId: product.id,
					ecigId: eId
				} },
				data: { stock }
			});
			else await prisma.storeInventory.create({ data: {
				productId: product.id,
				ecigId: eId,
				stock
			} });
		}
		count++;
	}
	return { count };
}
export { fetchStock as n, fetchProducts as t };
