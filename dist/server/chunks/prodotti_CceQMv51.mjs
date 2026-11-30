import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, i as Fragment, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Frontend } from "./Frontend_BsrcElsQ.mjs";
import { o as listProducts, r as formatPrice, s as productSlug } from "./products_BFuyc-56.mjs";
import { t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
// src/pages/prodotti.astro
var prodotti_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Prodotti,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Prodotti = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Prodotti;
	const { request, url } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	const q = url.searchParams.get("q") || "";
	const categoryIdStr = url.searchParams.get("category");
	const sortBy = url.searchParams.get("sort") || "new";
	let where = {};
	if (q) where.name = {
		contains: q,
		mode: "insensitive"
	};
	if (categoryIdStr) where.categoryId = Number(categoryIdStr);
	const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
	function queryParams(extra) {
		const sp = new URLSearchParams();
		if (q) sp.set("q", q);
		if (categoryIdStr) sp.set("category", categoryIdStr);
		if (sortBy !== "new") sp.set("sort", sortBy);
		Object.entries(extra).forEach(([k, v]) => sp.set(k, v));
		return `?${sp.toString()}`;
	}
	const [result, categories] = await Promise.all([listProducts({
		page,
		limit: 24,
		where
	}), prisma.category.findMany({ include: { products: true } })]);
	const { products, pagination } = result;
	return renderTemplate`${renderComponent($$result, "Frontend", $$Frontend, {
		"title": "Prodotti | 1.9.VAPES",
		"auth": auth
	}, { "default": ($$result) => renderTemplate`${maybeRenderHead($$result)}<section class="max-w-7xl mx-auto px-4 py-8 sm:py-12"><!-- Header --><div class="mb-8"><h1 class="font-display text-4xl sm:text-5xl">I Nostri <span class="text-gradient">Prodotti</span></h1><p class="mt-3 text-white/60">${pagination.total} prodotti trovati</p></div><div class="grid lg:grid-cols-4 gap-8"><!-- Sidebar Filters --><aside class="lg:col-span-1 space-y-6"><!-- Search --><div class="rounded-xl bg-zinc-900/40 border border-white/10 p-4"><h3 class="font-semibold mb-3 flex justify-left items-center gap-2"><i data-lucide="search" class="w-4 h-4 text-brand-yellow"></i> Cerca</h3><form method="get" action="/prodotti"><label for="searchInput" class="sr-only">Cerca prodotti</label><input id="searchInput" name="q"${addAttribute(q, "value")} placeholder="Cerca un prodotto..." class="w-full rounded-lg bg-black border border-white/20 px-3 py-2 text-sm focus:outline-none focus:border-brand-yellow"></form></div><!-- Categories --><div class="rounded-xl bg-zinc-900/40 border border-white/10 p-4"><h3 class="font-semibold mb-3 flex items-center gap-2"><i data-lucide="tag" class="w-4 h-4 text-brand-yellow"></i> Categorie${categoryIdStr || q ? renderTemplate`<a href="/prodotti?page=1" class="text-brand-yellow hover:text-white transition-colors flex items-center gap-2 ml-auto"><i data-lucide="x" class="w-3 h-3"></i> Reset filtro</a>` : null}</h3><div class="space-y-2">${categories.filter((c) => c.name).map((cat) => renderTemplate`<a${addAttribute(`/prodotti${queryParams({
		category: String(cat.id),
		page: "1"
	})}`, "href")}${addAttribute(`block py-2 px-3 rounded-lg text-sm transition-colors ${categoryIdStr && Number(categoryIdStr) === cat.id ? "bg-brand-yellow/15 text-brand-yellow font-semibold" : "hover:bg-white/5 hover:text-brand-yellow"}`, "class")}>${cat.name}${auth ? renderTemplate`<span class="text-white/30 text-xs">(${cat.products?.length || 0})</span>` : null}</a>`)}</div></div><!-- Sort --><div class="rounded-xl bg-zinc-900/40 border border-white/10 p-4"><h3 class="font-semibold mb-3 flex items-center gap-2"><span class="text-brand-yellow text-lg" style="font-family: system-ui;">⇅</span>Ordina per</h3><form method="get" action="/prodotti"><label for="sortSelect" class="sr-only">Ordinamento</label><select id="sortSelect" name="sort"${addAttribute(sortBy, "value")} onchange="this.form.requestSubmit()" class="w-full rounded-lg bg-black border border-white/20 px-3 py-2 text-sm focus:outline-none focus:border-brand-yellow"><option value="new">Più recenti</option><option value="price-asc"${addAttribute(sortBy === "price-asc", "selected")}>Prezzo crescente</option><option value="price-desc"${addAttribute(sortBy === "price-desc", "selected")}>Prezzo decrescente</option></select></form></div></aside><!-- Product Grid --><main class="lg:col-span-3">${products.length === 0 ? renderTemplate`<div class="rounded-xl bg-zinc-900/40 border border-white/10 p-12 text-center"><i data-lucide="package-x" class="w-12 h-12 text-white/30 mx-auto"></i><p class="mt-4 text-white/60">Nessun prodotto trovato.</p><a href="/prodotti" class="mt-4 inline-block text-brand-yellow hover:underline">Cancella filtri</a></div>` : renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`<div class="grid grid-cols-2 md:grid-cols-3 gap-4">${products.map((p) => renderTemplate`<a${addAttribute("/product/" + productSlug(p), "href")} class="group rounded-2xl bg-zinc-900/40 border border-white/10 overflow-hidden hover:border-brand-yellow/50 transition-all duration-300"><div class="relative aspect-square overflow-hidden bg-[#1a1a1a]">${p.ecigImageUrl ? renderTemplate`<img${addAttribute(p.ecigImageUrl, "src")}${addAttribute(p.name, "alt")} loading="lazy" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500">` : renderTemplate`<div class="w-full h-full flex items-center justify-center text-white/20"><i data-lucide="package" class="w-12 h-12"></i></div>`}</div><div class="p-4">${p.category && renderTemplate`<span class="text-brand-yellow text-xs font-semibold uppercase tracking-wider">${p.category.name}</span>`}<h3 class="mt-1 font-semibold text-sm line-clamp-2">${p.name}</h3><div class="mt-2 flex items-center justify-between">${auth ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`<span class="font-display text-xl text-brand-yellow" style="-webkit-text-stroke: 0.5px #000;">${formatPrice(p.price)} €</span><button type="button" class="h-8 w-8 inline-flex items-center justify-center rounded-full bg-brand-yellow text-black hover:bg-brand-yellow/90 transition-colors"><i data-lucide="plus" class="w-4 h-4"></i></button>` })}` : renderTemplate`<span class="text-white/30 text-xs italic">Prezzo riservato</span>`}</div></div></a>`)}</div>${pagination.totalPages > 1 && (() => {
		const pages = [];
		for (let p = Math.max(1, page - 2); p <= Math.min(pagination.totalPages, page + 2); p++) pages.push(p);
		if (pages[0] > 1) pages.unshift(1, "…");
		if (pages[pages.length - 1] < pagination.totalPages) pages.push("…", pagination.totalPages);
		return renderTemplate`<div class="mt-8 flex justify-center items-center gap-2"><a${addAttribute(page > 1 ? `/prodotti${queryParams({ page: String(page - 1) })}` : "#", "href")}${addAttribute(`h-9 w-9 inline-flex items-center justify-center rounded-full border border-white/20 transition-colors ${page <= 1 ? "opacity-30 pointer-events-none" : "hover:border-brand-yellow hover:text-brand-yellow"}`, "class")}><i data-lucide="chevron-left" class="w-4 h-4"></i></a>${pages.map((p) => p === "…" ? renderTemplate`<span class="text-white/30 text-lg leading-none">…</span>` : renderTemplate`<a${addAttribute(`/prodotti${queryParams({ page: String(p) })}`, "href")}${addAttribute(`h-9 w-9 inline-flex items-center justify-center rounded-full text-sm font-semibold transition-colors ${p === page ? "bg-brand-yellow text-black" : "border border-white/20 hover:border-brand-yellow hover:text-brand-yellow"}`, "class")}>${p}</a>`)}<a${addAttribute(page < pagination.totalPages ? `/prodotti${queryParams({ page: String(page + 1) })}` : "#", "href")}${addAttribute(`h-9 w-9 inline-flex items-center justify-center rounded-full border border-white/20 transition-colors ${page >= pagination.totalPages ? "opacity-30 pointer-events-none" : "hover:border-brand-yellow hover:text-brand-yellow"}`, "class")}><i data-lucide="chevron-right" class="w-4 h-4"></i></a></div>`;
	})()}` })}`}</main></div></section><script>
  (function () {
    const form = document.querySelector('form[action="/prodotti"]');
    if (form) {
      const input = document.getElementById('searchInput');
      if (input) form.addEventListener('submit', () => {});
    }
  })();
<\/script>` })}`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/prodotti.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/prodotti.astro";
var $$url = "/prodotti";
// \0virtual:astro:page:src/pages/prodotti@_@astro
var page = () => prodotti_exports;
export { page };
