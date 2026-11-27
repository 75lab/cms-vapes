import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { o as listProducts } from "./products_BFuyc-56.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import jwt from "jsonwebtoken";
// src/pages/api/search-products/index.astro
var search_products_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Index,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Index = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Index;
	const { request } = Astro;
	if (request.method !== "GET") return new Response(JSON.stringify({ error: "Metodo non consentito" }), {
		status: 405,
		headers: { "Content-Type": "application/json" }
	});
	const cookieHeader = request.headers.get("cookie") ?? "";
	if (!cookieHeader.match(/(?:^|;\s*)token=([^;]+)/)) return new Response(JSON.stringify({ error: "Non autenticato" }), {
		status: 401,
		headers: { "Content-Type": "application/json" }
	});
	try {
		jwt.verify(cookieHeader.match(/(?:^|;\s*)token=([^;]+)/)[1], process.env.JWT_SECRET);
	} catch {
		return new Response(JSON.stringify({ error: "Sessione non valida" }), {
			status: 401,
			headers: { "Content-Type": "application/json" }
		});
	}
	const url = new URL(request.url);
	const q = (url.searchParams.get("q") ?? "").trim();
	const payloadFull = jwt.verify(cookieHeader.match(/(?:^|;\s*)token=([^;]+)/)[1], process.env.JWT_SECRET);
	const isSuper = payloadFull.role === "SUPERADMIN";
	let searchWhere = q ? { OR: [
		{ name: { contains: `%${q}%` } },
		{ ecigReference: { contains: `%${q}%` } },
		{ ean: { contains: `%${q}%` } }
	] } : {};
	if (!isSuper && payloadFull.storeId != null) searchWhere.storeId = payloadFull.storeId;
	try {
		const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
		const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || "20")));
		const { products, pagination } = await listProducts({
			page,
			limit,
			where: searchWhere
		});
		const allStores = await prisma.store.findMany({ orderBy: { name: "asc" } });
		const currentEcigId = isSuper ? null : allStores.find((s) => s.id === payloadFull.storeId)?.ecigId ?? null;
		return new Response(JSON.stringify({
			success: true,
			products: products.map((p) => ({
				...p,
				_invTotal: p.inventory?.reduce((sum, i) => sum + (i.ecigId ? 0 : 0), 0) || 0,
				_byStore: Object.fromEntries((p.inventory || []).map((i) => [String(i.ecigId), i.stock]))
			})),
			stores: allStores.map((s) => ({
				ecigId: s.ecigId,
				id: s.id
			})),
			currentEcigId,
			pagination
		}), {
			status: 200,
			headers: { "Content-Type": "application/json" }
		});
	} catch (err) {
		return new Response(JSON.stringify({
			success: false,
			error: String(err)
		}), {
			status: 500,
			headers: { "Content-Type": "application/json" }
		});
	}
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/api/search-products/index.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/api/search-products/index.astro";
var $$url = "/api/search-products";
// \0virtual:astro:page:src/pages/api/search-products/index@_@astro
var page = () => search_products_exports;
export { page };
