import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import { t as renderScript } from "./script_FNssRQoD.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Frontend } from "./Frontend_BsrcElsQ.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
// src/pages/carrello.astro
var carrello_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Carrello,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Carrello = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Carrello;
	const { request, url } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	if (!auth) return new Response(null, {
		status: 302,
		headers: { Location: "/login?returnTo=/carrello" }
	});
	const stores = await prisma.store.findMany({ orderBy: { name: "asc" } });
	JSON.stringify(stores.map((s) => ({
		value: String(s.id),
		label: s.name
	})));
	const cartDataJson = JSON.stringify({
		stores,
		params: url.search
	});
	return renderTemplate`${renderComponent($$result, "Frontend", $$Frontend, {
		"title": "Carrello / Prenotazioni",
		"description": "Il tuo carrello di prenotazione 1.9.VAPES: rivedi i prodotti, modifica la quantità e prenota per il ritiro in negozio a Cinisi, Castelvetrano e Mazara del Vallo.",
		"auth": auth
	}, { "default": ($$result) => renderTemplate`${maybeRenderHead($$result)}<nav class="max-w-7xl mx-auto px-4 pt-6 text-sm flex items-center gap-2" aria-label="Breadcrumb"><a href="/" class="hover:text-brand-yellow transition-colors">Home</a><span aria-hidden="true" class="text-white/40">/</span><span class="text-white/60" aria-current="page">Carrello / Prenotazioni</span></nav><div id="toastArea" class="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none"></div><section id="carrello" class="max-w-7xl mx-auto px-4 py-6 sm:py-10"><div class="flex items-center gap-3 mb-8"><i data-lucide="shopping-cart" class="w-8 h-8 text-brand-yellow"></i><h1 class="font-display text-4xl sm:text-5xl text-brand-yellow tracking-wide">Carrello di Prenotazioni</h1></div><div class="grid lg:grid-cols-3 gap-8 xl:gap-12"><!-- LISTA PRODOTTI --><div class="lg:col-span-2"><div id="cartItems" class="flex flex-col gap-4"></div><!-- Stato carrello vuoto --><div id="emptyCart" class="hidden rounded-3xl border border-dashed border-white/20 bg-white/5 p-10 text-center"><i data-lucide="shopping-cart" class="mx-auto w-12 h-12 text-white/30"></i><h2 class="mt-4 font-display text-3xl text-brand-yellow">Carrello vuoto</h2><p class="mt-2 text-white/60">Vai alla scheda di un prodotto e clicca "Prenota per ritiro" per aggiungerlo al carrello.</p><a href="/prodotti" class="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-yellow text-brand-black font-semibold px-6 py-3 hover:bg-brand-gold transition-colors">Scopri i prodotti <i data-lucide="arrow-right" class="w-4 h-4"></i></a></div><!-- Loading overlay --><div id="cartLoading" class="hidden text-center py-10"><span class="inline-block w-6 h-5 border-2 border-white/30 border-t-brand-yellow rounded-full animate-spin"></span><p class="mt-2 text-white/50 text-sm">Caricamento…</p></div></div><!-- RIEPILOGO ORDINE (Aside) --><aside class="lg:col-span-1"><div class="rounded-3xl bg-brand-black/60 border border-white/10 p-6 sticky top-24"><div class="flex items-center justify-between mb-4"><h2 class="font-display text-2xl text-brand-yellow tracking-wide">Riepilogo</h2><button type="button" id="clearCart" class="text-xs font-semibold text-white/50 hover:text-brand-yellow transition-colors">Svuota</button></div><!-- Selezione negozio per il ritiro --><div class="rounded-2xl bg-white/5 border border-white/10 p-4 mb-4"><label for="storeSelect" class="flex items-center gap-2 text-sm font-semibold text-white/80 mb-2"><i data-lucide="map-pin" class="w-4 h-4 text-brand-yellow"></i> Negozio per il ritiro</label><select id="storeSelect" class="w-full rounded-full bg-brand-dark border border-white/20 px-4 py-2.5 text-sm focus:border-brand-yellow focus:outline-none" required><option value="">Scegli il negozio…</option></select><div class="mt-3"><label for="pickDate" class="flex items-center gap-2 text-sm font-semibold text-white/80"><i data-lucide="calendar-days" class="w-4 h-4 text-brand-yellow"></i> Data di ritiro</label><input id="pickDate" type="date" min="" max="" class="mt-2 w-full rounded-full bg-brand-dark border border-white/20 px-4 py-2.5 text-sm focus:border-brand-yellow focus:outline-none"><p id="pickDateErr" class="mt-1.5 text-xs text-red-400 hidden"></p></div></div><dl class="space-y-2.5 text-sm"><div class="flex items-center justify-between text-white/70"><span>Subtotale</span><span id="subtotal" class="font-semibold text-white">—</span></div><div class="flex items-center justify-between text-green-400"><span class="inline-flex items-center gap-1.5"><i data-lucide="tag" class="w-3.5 h-3.5"></i>Risparmio</span><span id="savings" class="font-semibold">—</span></div><div class="flex items-center justify-between text-white/50 text-xs"><span class="inline-flex items-center gap-1.5"><i data-lucide="check-circle" class="w-3.5 h-3.5"></i>Spedizione</span><span>Ritiro in negozio (gratuito)</span></div></dl><div class="mt-4 flex items-baseline justify-between"><span class="font-display text-xl text-white">Totale</span><span id="total" class="font-display text-3xl text-brand-yellow">—</span></div><label class="mt-4 flex items-start gap-2 text-xs text-white/70 cursor-pointer"><input type="checkbox" id="ageConfirm" class="mt-0.5 h-4 w-4 accent-[#FACC15]"><span>Ho maggiore età (18+) e accetto di acquistare un prodotto con nicotina.</span></label><button type="submit" id="reserveBtn" disabled class="mt-3 w-full h-12 flex items-center justify-center gap-2 rounded-full bg-brand-yellow text-brand-black font-semibold hover:bg-brand-gold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"><i data-lucide="store" class="w-5 h-5"></i> Prenota per ritiro</button><p class="mt-3 text-center text-xs text-white/40"><i data-lucide="shield-check" class="w-3.5 h-3.5 inline"></i> Dati protetti · Conferma in negozio</p></div></aside></div><!-- Promozioni / fiducia --><div class="mt-10 grid sm:grid-cols-3 gap-4"><div class="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-4"><i data-lucide="store" class="w-6 h-6 text-brand-yellow"></i><div><p class="font-semibold text-sm">Ritiro in negozio</p><p class="text-xs text-white/50">Prenota online, ritira in ${stores.length} sedi</p></div></div><div class="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-4"><i data-lucide="badge-check" class="w-6 h-6 text-brand-yellow"></i><div><p class="font-semibold text-sm">Garanzia ufficiale</p><p class="text-xs text-white/50">18 mesi di garanzia</p></div></div><div class="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-4"><i data-lucide="headphones" class="w-6 h-6 text-brand-yellow"></i><div><p class="font-semibold text-sm">Assistenza esperti</p><p class="text-xs text-white/50">Consiglio prima dell'acquisto</p></div></div></div></section>` })}<!-- JS del carrello — fuori dal layout, non si mescola con quello del Frontend. --><div id="cartData" hidden>${cartDataJson}</div>${renderScript($$result, "/Users/kravmac-max/Documents/cms-vape/src/pages/carrello.astro?astro&type=script&index=0&lang.ts")}`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/carrello.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/carrello.astro";
var $$url = "/carrello";
// \0virtual:astro:page:src/pages/carrello@_@astro
var page = () => carrello_exports;
export { page };
