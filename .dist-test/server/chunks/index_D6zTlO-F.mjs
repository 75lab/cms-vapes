import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { t as fetchProducts } from "./ecig360_D-0llSG7.mjs";
import jwt from "jsonwebtoken";
// src/pages/api/sync-products/index.astro
var sync_products_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Index,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Index = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Index;
	const { request } = Astro;
	if (request.method !== "POST") return new Response(JSON.stringify({ error: "Metodo non consentito" }), { status: 405 });
	const cookieHeader = request.headers.get("cookie") ?? "";
	if (!cookieHeader.match(/(?:^|;\s*)token=([^;]+)/)) return new Response(JSON.stringify({ error: "Non autenticato" }), { status: 401 });
	try {
		jwt.verify(cookieHeader.match(/(?:^|;\s*)token=([^;]+)/)[1], process.env.JWT_SECRET);
	} catch {
		return new Response(JSON.stringify({ error: "Sessione non valida" }), { status: 401 });
	}
	try {
		const stores = await prisma.store.findMany({
			where: { ecigId: { gt: 0 } },
			select: {
				id: true,
				name: true,
				ecigId: true
			}
		});
		if (!stores.length) return new Response(JSON.stringify({
			success: false,
			error: "Nessuno store con ecigId configurato"
		}), { status: 400 });
		const details = [];
		for (const store of stores) try {
			const result = await fetchProducts(store.ecigId);
			details.push({
				storeId: store.ecigId ?? 0,
				ecigId: store.ecigId ?? 0,
				name: store.name,
				created: result.created,
				updated: result.updated,
				debug: result.debug
			});
			await prisma.syncLog.create({ data: {
				storeId: store.id,
				action: "products",
				status: "success",
				itemCount: result.count
			} });
		} catch (err) {
			const safeErr = String(err).length > 188 ? String(err).slice(0, 185) + "..." : String(err);
			details.push({
				storeId: store.ecigId ?? 0,
				ecigId: store.ecigId ?? 0,
				name: store.name,
				created: 0,
				updated: 0,
				debug: { error: safeErr }
			});
			await prisma.syncLog.create({ data: {
				storeId: store.id,
				action: "products",
				status: "error",
				error: safeErr
			} });
		}
		const totalCreated = details.reduce((s, d) => s + d.created, 0);
		const totalUpdated = details.reduce((s, d) => s + d.updated, 0);
		return new Response(JSON.stringify({
			success: true,
			created: totalCreated,
			updated: totalUpdated,
			details
		}), { status: 200 });
	} catch (err) {
		return new Response(JSON.stringify({
			success: false,
			error: String(err)
		}), { status: 500 });
	}
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/api/sync-products/index.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/api/sync-products/index.astro";
var $$url = "/api/sync-products";
// \0virtual:astro:page:src/pages/api/sync-products/index@_@astro
var page = () => sync_products_exports;
export { page };
