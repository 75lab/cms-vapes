import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
// src/pages/api/cart/index.astro
var cart_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Index,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Index = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Index;
	const { request, cookies } = Astro;
	if (request.method !== "POST") return new Response(JSON.stringify({ error: "Metodo non consentito" }), { status: 405 });
	const tokenMatch = (request.headers.get("cookie") ?? "").match(/(?:^|;\s*)token=([^;]+)/);
	if (!tokenMatch) return new Response(JSON.stringify({ error: "Non autenticato" }), { status: 401 });
	let authPayload = null;
	try {
		authPayload = (await import("jsonwebtoken")).default.verify(tokenMatch[1], process.env.JWT_SECRET);
	} catch (_e) {
		return new Response(JSON.stringify({ error: "Sessione non valida" }), { status: 401 });
	}
	const user = await prisma.user.findUnique({
		where: { id: authPayload.sub },
		select: {
			storeId: true,
			store: { select: { ecigId: true } }
		}
	});
	if (!user) return new Response(JSON.stringify({ error: "Utente non trovato" }), { status: 404 });
	const body = await request.json();
	const items = Array.isArray(body.items) ? body.items : [];
	if (items.length === 0) return new Response(JSON.stringify({ error: "Nessun articolo" }), { status: 400 });
	const products = await prisma.product.findMany({
		where: { OR: items.flatMap((i) => [i.ecigReference ? { ecigReference: String(i.ecigReference) } : {}, i.productId !== void 0 && Number.isInteger(Number(i.productId)) ? { id: Number(i.productId) } : {}].filter(Boolean)) },
		include: {
			inventory: true,
			store: true
		}
	});
	const byRef = new Map(products.map((p) => [String(p.ecigReference ?? ""), p]));
	const byId = new Map(products.map((p) => [p.id, p]));
	for (const item of items) {
		const product = byRef.get(String(item.ecigReference ?? "")) || (item.productId !== void 0 ? byId.get(Number(item.productId)) : null);
		if (!product) return new Response(JSON.stringify({ error: `Prodotto ${item.ecigReference ?? item.productId} non trovato` }), { status: 404 });
		if (((product.inventory?.find((inv) => inv.ecigId === user.store?.ecigId))?.stock ?? 0) - (Number(item.quantity) || 1) < 0) return new Response(JSON.stringify({ error: `Giacenza insufficiente per ${product.name}` }), { status: 409 });
	}
	return new Response(JSON.stringify({
		ok: true,
		itemsCount: items.length
	}), { status: 200 });
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/api/cart/index.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/api/cart/index.astro";
var $$url = "/api/cart";
// \0virtual:astro:page:src/pages/api/cart/index@_@astro
var page = () => cart_exports;
export { page };
