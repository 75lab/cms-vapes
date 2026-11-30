import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { n as fetchStock } from "./ecig360_D-0llSG7.mjs";
import jwt from "jsonwebtoken";
// src/pages/api/sync-stock/index.astro
var sync_stock_exports = /* @__PURE__ */ __exportAll({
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
		let total = 0;
		for (const store of stores) try {
			const result = await fetchStock(store.ecigId);
			total += result.count;
			await prisma.syncLog.create({ data: {
				storeId: store.id,
				action: "stock",
				status: "success",
				itemCount: result.count
			} });
		} catch (err) {
			const safeErr = String(err).length > 188 ? String(err).slice(0, 185) + "..." : String(err);
			await prisma.syncLog.create({ data: {
				storeId: store.id,
				action: "stock",
				status: "error",
				error: safeErr
			} });
		}
		return new Response(JSON.stringify({
			success: true,
			count: total
		}), { status: 200 });
	} catch (err) {
		return new Response(JSON.stringify({
			success: false,
			error: String(err)
		}), { status: 500 });
	}
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/api/sync-stock/index.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/api/sync-stock/index.astro";
var $$url = "/api/sync-stock";
// \0virtual:astro:page:src/pages/api/sync-stock/index@_@astro
var page = () => sync_stock_exports;
export { page };
