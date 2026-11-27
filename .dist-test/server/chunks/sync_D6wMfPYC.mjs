import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import { t as renderScript } from "./script_FNssRQoD.mjs";
import "./compiler_-rizrQ49.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { t as $$Layout } from "./Layout_BO5uXjUS.mjs";
import { n as isAdmin, t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
// src/pages/admin/sync.astro
var sync_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Sync,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Sync = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Sync;
	const { request } = Astro;
	if (request.method !== "GET") return new Response(JSON.stringify({ error: "Metodo non consentito" }), { status: 405 });
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	if (!auth || !isAdmin(auth.role)) return new Response(JSON.stringify({ error: "Non autenticato" }), { status: 401 });
	const syncLogs = await prisma.syncLog.findMany({
		orderBy: { createdAt: "desc" },
		take: 50,
		include: { store: { select: { name: true } } }
	});
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Sincronizzazione",
		"auth": auth
	})}${maybeRenderHead($$result)}<main class="p-4"><div class="max-w-6xl mx-auto"><h1 class="text-2xl font-bold mb-4">Sincronizzazione ECIG360</h1><button type="button" class="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[.98] transition" onclick="syncAll()">Sincronizza cataloghi (tutti)</button><div id="syncResult" class="hidden rounded-lg bg-gray-100 p-4 text-sm mb-6"><div id="syncResultBody"></div></div><h2 class="text-lg font-semibold mb-3">Log ultime sincronizzazioni</h2><div class="overflow-x-auto rounded-lg border"><table class="w-full text-sm text-left"><thead><tr class="border-b bg-gray-50 dark:bg-slate-800"><th class="px-4 py-2 font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Data</th><th class="px-4 py-2 font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Store</th><th class="px-4 py-2 font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Azione</th><th class="px-4 py-2 font-semibold uppercase tracking-wide text-right text-slate-600 dark:text-slate-300">Items</th><th class="px-4 py-2 font-semibold uppercase tracking-wide text-center text-slate-600 dark:text-slate-300">Stato</th><th class="px-4 py-2 font-semibold uppercase tracking-wide text-red-600 dark:text-red-400">Errore</th></tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-700">${syncLogs.map((log) => renderTemplate`<tr><td class="px-4 py-2">${new Date(log.createdAt).toLocaleString("it-IT")}</td><td class="px-4 py-2">${log.store?.name ?? "—"}</td><td class="px-4 py-2">${log.action}</td><td class="px-4 py-2 text-right">${String(log.itemCount ?? "—")}</td><td class="px-4 py-2 text-center"><span${addAttribute(`${log.status === "success" ? "bg-green-100 text-green-800" : log.status === "error" ? "bg-red-100 text-red-800" : "bg-gray-200 text-gray-700"} inline-block px-2 py-0.5 rounded text-xs font-semibold`, "class")}>${log.status}</span></td><td class="px-4 py-2 text-red-600 truncate max-w-xs">${log.error ?? "—"}</td></tr>`)}</tbody></table></div></div></main>${renderScript($$result, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/sync.astro?astro&type=script&index=0&lang.ts")}`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/sync.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/sync.astro";
var $$url = "/admin/sync";
// \0virtual:astro:page:src/pages/admin/sync@_@astro
var page = () => sync_exports;
export { page };
