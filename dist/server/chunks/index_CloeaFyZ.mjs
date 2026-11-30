import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_CdfqH0Gd.mjs";
import { r as isSuperAdmin, t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { r as formatPrice } from "./products_BFuyc-56.mjs";
import { Prisma } from "@prisma/client";
// src/server/api/dashboard.ts
async function getDashboardKPI() {
	const thirtyDaysAgo = /* @__PURE__ */ new Date((/* @__PURE__ */ new Date()).getTime() - 2592e6);
	const [stores, products, users, pendingOrders, customersAwaitingApproval] = await Promise.all([
		prisma.store.count(),
		prisma.product.count(),
		prisma.user.count({ where: { role: "USER" } }),
		prisma.order.count({ where: { status: "PENDING" } }),
		prisma.user.count({ where: {
			role: "USER",
			status: "PENDING"
		} })
	]);
	const [salesLast30, salesTotal] = await Promise.all([prisma.order.aggregate({
		where: {
			status: "PAID",
			createdAt: { gte: thirtyDaysAgo }
		},
		_sum: { total: true }
	}), prisma.order.aggregate({
		where: { status: "PAID" },
		_sum: { total: true }
	})]);
	const lowStockProducts = await prisma.$queryRaw(Prisma.sql`
      SELECT
        si.ecigId,
        si.stock,
        p.sku,
        p.name AS productName,
        p.price,
        s.name AS storeName
      FROM StoreInventory si
      LEFT JOIN Product p ON p.id = si.productId
      LEFT JOIN Store s ON s.ecigId = si.ecigId
      WHERE si.stock <= 0
      ORDER BY si.stock ASC
      LIMIT 10
    `);
	const recentOrders = await prisma.order.findMany({
		where: { status: "PENDING" },
		orderBy: { createdAt: "desc" },
		take: 5,
		select: {
			id: true,
			user: { select: { email: true } },
			createdAt: true,
			total: true,
			items: { select: { id: true } }
		}
	});
	return {
		stores,
		products,
		users,
		pendingOrders,
		customersAwaitingApproval,
		salesLast30Days: (salesLast30._sum.total ?? Prisma.Decimal(0)).toString(),
		salesTotal: (salesTotal._sum.total ?? Prisma.Decimal(0)).toString(),
		lowStockProducts: lowStockProducts.map((si) => ({
			sku: si.sku,
			name: si.productName,
			ecigId: si.ecigId,
			storeName: si.storeName ?? null,
			stock: si.stock,
			price: si.price
		})),
		recentOrders: recentOrders.map((o) => ({
			...o,
			email: o.user.email,
			itemsCount: o.items.length
		}))
	};
}
// src/pages/admin/index.astro
var admin_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Index,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Index = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Index;
	const { request } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	if (!auth || !isSuperAdmin(auth.role)) return new Response("Solo super admin", { status: 403 });
	const kpi = await getDashboardKPI();
	const fmt = (v) => v ? new Number(v).toLocaleString("it-IT") + " €" : "0.00 €";
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Dashboard",
		"auth": auth
	})}${maybeRenderHead($$result)}<div class="mx-auto max-w-5xl px-3 py-6 sm:px-4 sm:py-8"><!-- Header --><div class="mb-5 flex items-end justify-between sm:mb-6"><div><h1 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Dashboard</h1><p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Panoramica su tutti i punti vendita, clienti e ordini.</p></div></div><!-- Alert: clienti in attesa (azione rapida) -->${kpi.customersAwaitingApproval > 0 && renderTemplate`<div class="mb-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm dark:border-amber-800/60 dark:bg-amber-950"><span class="text-lg" aria-hidden>⏳</span><div class="flex-1"><span class="font-medium text-amber-800 dark:text-amber-300">${kpi.customersAwaitingApproval}</span><span class="text-amber-700 dark:text-amber-400"> clienti in attesa di approvazione</span></div><a href="/admin/customers" class="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">Gestisci</a></div>`}<!-- KPI grid — bento style: 2x4 compact --><section class="mb-5 grid gap-3 sm:grid-cols-4" aria-label="Indicatori principali"><!-- Store --><div class="group rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Store</p><p class="mt-1 text-xl font-bold text-slate-900 dark:text-white">${kpi.stores}</p></div><!-- Prodotti --><div class="group rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Prodotti</p><p class="mt-1 text-xl font-bold text-blue-600 dark:text-blue-400">${kpi.products}</p></div><!-- Utenti --><div class="group rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Utenti</p><p class="mt-1 text-xl font-bold text-slate-900 dark:text-white">${kpi.users}</p></div><!-- Vendite 30gg + Totali (card composita) --><div class="group rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Vendite</p><div class="mt-1 space-y-[3px]"><p class="text-base font-bold text-emerald-600 dark:text-emerald-400">${fmt(kpi.salesLast30Days)}</p><p class="text-[.7rem] text-slate-400 dark:text-slate-500">Totale: ${fmt(kpi.salesTotal)}</p></div></div><!-- Ordini in corso --><div class="group rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Ordini</p><p class="mt-1 text-xl font-bold text-violet-600 dark:text-violet-400">${kpi.pendingOrders}</p></div><!-- Stock basso (badge) -->${kpi.lowStockProducts.length > 0 ? renderTemplate`<div class="group rounded-xl border border-red-200 px-3 py-[1.15rem] transition hover:border-red-300 dark:border-red-800/60 dark:bg-slate-900 dark:hover:border-red-700"><p class="text-[.7rem] font-medium uppercase tracking-wider text-red-500 dark:text-red-400">Stock basso</p><p class="mt-1 text-xl font-bold text-red-600 dark:text-red-400">${kpi.lowStockProducts.length}</p></div>` : renderTemplate`<div class="group rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Stock</p><p class="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">✓</p></div>`}<!-- Card composita: stock + ordini recenti (occupano 2 colonne) --><div class="group rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Prodotti sotto stock</p>${kpi.lowStockProducts.length === 0 ? renderTemplate`<div class="mt-1 flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400"><span>✓</span><span class="text-xs font-medium">Tutto a posto</span></div>` : renderTemplate`<ul class="mt-1 space-y-[3px] text-xs leading-relaxed">${kpi.lowStockProducts.slice(0, 5).map((p) => renderTemplate`<li class="flex items-center gap-2 text-slate-700 dark:text-slate-300"><span class="inline-block w-[5.5em] truncate font-mono text-slate-400 dark:text-slate-500">${p.sku ?? "—"}</span><span class="truncate font-medium text-slate-800 dark:text-slate-200">${p.name}</span><span class="ml-auto font-bold text-red-500 dark:text-red-400">${p.stock}</span></li>`)}</ul>`}</div><!-- Storico ordini: ultimi 5 (occupa 2 colonne) --><div class="group rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Ultime prenotazioni</p>${kpi.recentOrders.length === 0 ? renderTemplate`<div class="mt-1 text-xs text-slate-400 dark:text-slate-500">Nessuna prenotazione.</div>` : renderTemplate`<ul class="mt-1 space-y-[5px] text-xs">${kpi.recentOrders.slice(0, 5).map((o) => renderTemplate`<li class="flex items-center gap-2 text-slate-600 dark:text-slate-350"><span class="font-mono text-[.6rem] text-slate-400 dark:text-slate-500">#${o.id}</span><span class="truncate font-medium text-slate-700 dark:text-slate-300">${o.email}</span><span class="ml-auto font-medium text-slate-800 dark:text-white">${formatPrice(o.total)}</span></li>`)}</ul>`}</div><!-- Chiusura grid --></section></div>`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/index.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/index.astro";
var $$url = "/admin";
// \0virtual:astro:page:src/pages/admin/index@_@astro
var page = () => admin_exports;
export { page };
