import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import jwt from "jsonwebtoken";
// src/pages/api/sync/stock/[storeId].astro
var _storeId__exports = /* @__PURE__ */ __exportAll({
	default: () => $$StoreId,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$StoreId = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$StoreId;
	const { request, params } = Astro;
	const cookieHeader = request.headers.get("cookie") ?? "";
	if (request.method !== "POST") return new Response(JSON.stringify({ error: "Metodo non consentito" }), { status: 405 });
	const match = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
	if (!match) return new Response(JSON.stringify({ error: "Non autenticato" }), { status: 401 });
	try {
		jwt.verify(match[1], process.env.JWT_SECRET);
	} catch {
		return new Response(JSON.stringify({ error: "Sessione non valida" }), { status: 401 });
	}
	const storeId = params.storeId;
	if (!storeId) return new Response(JSON.stringify({ error: "Store ID mancante" }), { status: 400 });
	const baseUrl = process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net";
	const apiKey = process.env.ECIG360_API_KEY;
	if (!apiKey) return new Response(JSON.stringify({ error: "ECIG360_API_KEY non configurata" }), { status: 500 });
	try {
		const url = `${baseUrl}/collegamenti-esterni/giacenze/${storeId}`;
		const data = await (await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } })).json();
		if (!data.articoli || !Array.isArray(data.articoli)) return new Response(JSON.stringify({
			success: false,
			error: "Formato risposta ECIG360 non valido"
		}), { status: 502 });
		const articoli = data.articoli;
		let count = 0;
		const stores = await prisma.store.findMany();
		for (const a of articoli) {
			const ecigRef = String(a.reference ?? "").trim();
			if (!ecigRef) continue;
			const stock = typeof a.giacenza === "number" ? a.giacenza : 0;
			const product = await prisma.product.findFirst({ where: { ecigReference: ecigRef } });
			if (!product) continue;
			for (const s of stores) {
				const ecigId = s.ecigId ?? 0;
				if (await prisma.storeInventory.findFirst({ where: {
					productId: product.id,
					ecigId
				} })) await prisma.storeInventory.update({
					where: { productId_ecigId: {
						productId: product.id,
						ecigId
					} },
					data: { stock }
				});
				else await prisma.storeInventory.create({ data: {
					productId: product.id,
					ecigId,
					stock
				} });
			}
			count++;
		}
		return new Response(JSON.stringify({
			success: true,
			count
		}), { status: 200 });
	} catch (err) {
		return new Response(JSON.stringify({
			success: false,
			error: String(err)
		}), { status: 500 });
	}
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/api/sync/stock/[storeId].astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/api/sync/stock/[storeId].astro";
var $$url = "/api/sync/stock/[storeId]";
// \0virtual:astro:page:src/pages/api/sync/stock/[storeId]@_@astro
var page = () => _storeId__exports;
export { page };
