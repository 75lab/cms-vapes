import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, i as Fragment, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_BO5uXjUS.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { c as setStock, r as formatPrice } from "./products_BFuyc-56.mjs";
import { n as isAdmin, t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
import { i as customerWhere, u as productWhere } from "./stores_DszI2_Yv.mjs";
import jwt from "jsonwebtoken";
// src/pages/admin/products.astro
var products_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Products,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Products = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Products;
	const { request } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	if (!auth) return new Response("Non autenticato", { status: 401 });
	const match = (request.headers.get("cookie") ?? "").match(/(?:^|;\s*)token=([^;]+)/);
	if (!match) return new Response("Non autenticato", { status: 401 });
	let payload;
	try {
		payload = jwt.verify(match[1], process.env.JWT_SECRET);
	} catch {
		return new Response("Sessione non valida", { status: 401 });
	}
	if (!isAdmin(payload.role)) return new Response("Admin richiesto", { status: 403 });
	const authFull = payload;
	const authStoreEcigId = authFull.storeId ? (await prisma.store.findUnique({
		where: { id: authFull.storeId },
		select: { ecigId: true }
	})).ecigId ?? null : null;
	const url = new URL(request.url);
	const editIdRaw = url.searchParams.get("edit");
	function slugify(s) {
		return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
	}
	if (request.method === "POST") {
		const fd = await request.formData();
		const categoryDeleteId = String(fd.get("categoryDeleteId") ?? "").trim();
		if (categoryDeleteId) {
			try {
				await prisma.category.delete({ where: { id: Number(categoryDeleteId) } });
			} catch {}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/products" }
			});
		}
		const categoryEditId = String(fd.get("categoryEditId") ?? "").trim();
		const categoryName = (fd.get("categoryName") ?? "").toString().trim();
		if (categoryEditId || categoryName) {
			if (!categoryName) return new Response(JSON.stringify({ error: "Nome categoria obbligatorio" }), { status: 400 });
			if (categoryEditId) await prisma.category.update({
				where: { id: Number(categoryEditId) },
				data: {
					name: categoryName,
					slug: slugify(categoryName)
				}
			});
			else await prisma.category.create({ data: {
				name: categoryName,
				slug: slugify(categoryName)
			} });
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/products" }
			});
		}
		const brandEditId = String(fd.get("brandEditId") ?? "").trim();
		const brandNameVal = (fd.get("brandName") ?? "").toString().trim();
		if (brandEditId || brandNameVal) {
			if (!brandNameVal) return new Response(JSON.stringify({ error: "Nome marca obbligatorio" }), { status: 400 });
			if (brandEditId) await prisma.brand.update({
				where: { id: Number(brandEditId) },
				data: {
					name: brandNameVal,
					slug: slugify(brandNameVal)
				}
			});
			else await prisma.brand.create({ data: {
				name: brandNameVal,
				slug: slugify(brandNameVal)
			} });
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/products" }
			});
		}
		const deleteBrandId = String(fd.get("deleteBrandId") ?? "").trim();
		if (deleteBrandId) {
			try {
				await prisma.brand.delete({ where: { id: Number(deleteBrandId) } });
			} catch {}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/products" }
			});
		}
		const supplierDeleteId = String(fd.get("supplierDeleteId") ?? "").trim();
		if (supplierDeleteId) {
			try {
				await prisma.supplier.delete({ where: { id: Number(supplierDeleteId) } });
			} catch {}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/products" }
			});
		}
		const supplierEditId = String(fd.get("supplierEditId") ?? "").trim();
		const supplierNameVal = (fd.get("supplierName") ?? "").toString().trim();
		if (supplierEditId || supplierNameVal) {
			if (!supplierNameVal) return new Response(JSON.stringify({ error: "Nome fornitore obbligatorio" }), { status: 400 });
			if (supplierEditId) await prisma.supplier.update({
				where: { id: Number(supplierEditId) },
				data: {
					name: supplierNameVal,
					slug: slugify(supplierNameVal)
				}
			});
			else await prisma.supplier.create({ data: {
				name: supplierNameVal,
				slug: slugify(supplierNameVal)
			} });
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/products" }
			});
		}
		const editId = String(fd.get("editId") ?? "").trim();
		const deleteId = String(fd.get("deleteId") ?? "").trim();
		const name = (fd.get("name") ?? "").toString().trim();
		const description = fd.get("description") && String(fd.get("description")).trim() ? String(fd.get("description")) : null;
		const price = Number(fd.get("price"));
		const imageUrl = fd.get("imageUrl") && String(fd.get("imageUrl")).trim() ? String(fd.get("imageUrl")) : null;
		const categoryIdRaw = String(fd.get("categoryId") ?? "").trim();
		const categoryId = categoryIdRaw ? Number(categoryIdRaw) : null;
		const brandIdRaw = String(fd.get("brandId") ?? "").trim();
		const brandId = brandIdRaw ? Number(brandIdRaw) : null;
		const minStock = Number(fd.get("minStock")) || 0;
		const eanVal = (fd.get("ean") ?? "").toString().trim();
		const ecigImageUrlVal = (fd.get("ecigImageUrl") ?? "").toString().trim();
		const supplierIdRaw = String(fd.get("supplierId") ?? "").trim();
		const supplierId = supplierIdRaw ? Number(supplierIdRaw) : null;
		const isSuper = auth.role === "SUPERADMIN";
		const myStoreId = isSuper ? null : auth.storeId ?? null;
		if (deleteId) {
			const id = Number(deleteId);
			const where = isSuper ? { id } : {
				id,
				storeId: myStoreId
			};
			try {
				await prisma.orderItem.deleteMany({ where: { productId: id } });
				await prisma.productImage.deleteMany({ where: { productId: id } });
				await prisma.storeInventory.deleteMany({ where: { productId: id } });
				await prisma.productToProduct.deleteMany({ where: { OR: [{ productId: id }, { relatedProductId: id }] } });
				await prisma.product.delete({ where });
			} catch {}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/products" }
			});
		}
		if (!name) return new Response(JSON.stringify({ error: "Nome obbligatorio" }), { status: 400 });
		if (price < 0) return new Response(JSON.stringify({ error: "Prezzo non negativo" }), { status: 400 });
		if (editId) {
			const id = Number(editId);
			const where = isSuper ? { id } : {
				id,
				storeId: myStoreId
			};
			await prisma.product.update({
				where,
				data: {
					name,
					description,
					price,
					imageUrl: imageUrl || null,
					category: categoryId ? { connect: { id: categoryId } } : {},
					brand: brandId ? { connect: { id: brandId } } : {},
					store: myStoreId ? { connect: { id: myStoreId } } : {},
					supplier: supplierId ? { connect: { id: supplierId } } : {},
					minStock,
					ean: eanVal || null,
					ecigImageUrl: ecigImageUrlVal || null
				}
			});
			const storeKeys = [...fd.keys()].filter((k) => k.startsWith("stock-"));
			for (const key of storeKeys) {
				const sid = Number(key.split("-")[1]);
				const val = Number(fd.get(key) ?? 0);
				await setStock(id, sid, val);
			}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/products" }
			});
		}
		const newProduct = await prisma.product.create({ data: {
			name,
			description,
			price,
			imageUrl: imageUrl || null,
			category: categoryId ? { connect: { id: categoryId } } : {},
			brand: brandId ? { connect: { id: brandId } } : {},
			store: myStoreId ? { connect: { id: myStoreId } } : {},
			supplier: supplierId ? { connect: { id: supplierId } } : {},
			minStock,
			ean: eanVal || null,
			ecigImageUrl: ecigImageUrlVal || null
		} });
		const storeKeys = [...fd.keys()].filter((k) => k.startsWith("stock-"));
		for (const key of storeKeys) {
			const sid = Number(key.split("-")[1]);
			const val = Number(fd.get(key) ?? 0);
			await setStock(newProduct.id, sid, val);
		}
		return new Response(null, {
			status: 303,
			headers: { Location: "/admin/products" }
		});
	}
	const isSuper = auth.role === "SUPERADMIN";
	const ordersProductWhere = isSuper ? {} : { product: { storeId: auth.storeId } };
	const [products, categories, brands, stores, suppliers, userCount, orders] = await Promise.all([
		prisma.product.findMany({
			where: productWhere(auth),
			include: {
				category: true,
				store: true,
				inventory: true
			}
		}),
		prisma.category.findMany(),
		prisma.brand.findMany({ orderBy: { name: "asc" } }),
		prisma.store.findMany({ orderBy: { name: "asc" } }),
		prisma.supplier.findMany({ orderBy: { name: "asc" } }),
		prisma.user.count({ where: customerWhere(auth) }),
		prisma.order.findMany({
			where: { items: { some: ordersProductWhere } },
			include: {
				user: true,
				items: { include: { product: { include: { category: true } } } }
			},
			orderBy: { createdAt: "desc" }
		})
	]);
	const lowStock = products.filter((p) => {
		const storeIdsForUser = isSuper ? stores.map((s) => s.ecigId) : [authStoreEcigId];
		return (p.inventory.find((i) => storeIdsForUser.includes(i.ecigId))?.stock ?? 0) <= 5;
	});
	const recentOrders = orders.slice(0, 6);
	const PAGE_SIZE = 20;
	const pageRaw = url.searchParams.get("page");
	const pageNum = Math.max(1, Number(pageRaw) || 1);
	const totalProducts = products.length;
	const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
	const pagedProducts = products.slice((pageNum - 1) * PAGE_SIZE, pageNum * PAGE_SIZE);
	const categorySales = /* @__PURE__ */ new Map();
	for (const order of orders) for (const item of order.items) {
		const cat = item.product.category?.name ?? "Nessuna categoria";
		categorySales.set(cat, (categorySales.get(cat) ?? 0) + Number(item.price) * item.quantity);
	}
	const categorySalesArr = [...categorySales.entries()].sort((a, b) => b[1] - a[1]);
	const maxCatSale = categorySalesArr.length ? categorySalesArr[0][1] : 0;
	const invPerProduct = /* @__PURE__ */ new Map();
	for (const p of products) {
		const byStore = {};
		let total = 0;
		for (const inv of p.inventory ?? []) byStore[String(inv.ecigId)] = inv.stock;
		for (const s of stores) total += byStore[String(s.ecigId)] ?? 0;
		invPerProduct.set(p.id, {
			byStore,
			total
		});
	}
	const currentStoreEcigId = isSuper ? null : stores.find((s) => s.id === auth.storeId)?.ecigId ?? 0;
	const statusMeta = {
		PENDING: {
			label: "In attesa",
			cls: "status-pending"
		},
		PAID: {
			label: "Pagato",
			cls: "status-paid"
		},
		SHIPPED: {
			label: "Spedito",
			cls: "status-shipped"
		},
		CANCELLED: {
			label: "Annullato",
			cls: "status-cancelled"
		}
	};
	const kpis = [
		{
			label: "Prodotti",
			value: products.length,
			icon: "📦",
			accent: "#2563eb"
		},
		{
			label: "Categorie",
			value: categories.length,
			icon: "🏷️",
			accent: "#7c3aed"
		},
		{
			label: "Utenti",
			value: userCount,
			icon: "👥",
			accent: "#059669"
		},
		{
			label: "Ordini",
			value: orders.length,
			icon: "🧾",
			accent: "#db2777"
		}
	];
	function orderQty(items) {
		return items.reduce((s, i) => s + i.quantity, 0);
	}
	let editing = null;
	if (editIdRaw) editing = await prisma.product.findUnique({
		where: { id: Number(editIdRaw) },
		include: {
			category: true,
			inventory: true,
			brand: true
		}
	});
	const editCatRaw = url.searchParams.get("editCat");
	let editingCategory = null;
	let categoryModalOpen = false;
	let editingSupplier = null;
	let supplierModalOpen = false;
	const STORE_ID = Number(process.env.STORE_ID ?? "166");
	if (editCatRaw != null) {
		categoryModalOpen = true;
		if (editCatRaw) editingCategory = await prisma.category.findUnique({ where: { id: Number(editCatRaw) } });
	}
	const editSupRaw = url.searchParams.get("editSup");
	if (editSupRaw != null) {
		supplierModalOpen = true;
		if (editSupRaw) editingSupplier = await prisma.supplier.findUnique({ where: { id: Number(editSupRaw) } });
	}
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Prodotti",
		"auth": auth,
		"data-astro-cid-rzz7zcz4": true
	})}${maybeRenderHead($$result)}<main class="mx-auto max-w-5xl px-3 py-6 sm:px-4 sm:py-[1.2rem]" data-astro-cid-rzz7zcz4><div class="mb-5 flex items-end justify-between sm:mb-6" data-astro-cid-rzz7zcz4><h1 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl" data-astro-cid-rzz7zcz4>${isSuper ? "Gestione prodotti" : "Dashboard negozio"}</h1><div class="flex gap-2" data-astro-cid-rzz7zcz4><button type="button" class="rounded-lg bg-blue-600 px-3 py-[7px] text-xs font-semibold text-white hover:bg-blue-700 active:scale-[.98] transition" onclick="syncProducts()" data-astro-cid-rzz7zcz4>Sincronizza cataloghi</button><button type="button" class="rounded-lg bg-emerald-600 px-3 py-[7px] text-xs font-semibold text-white hover:bg-emerald-700 active:scale-[.98] transition" onclick="syncStock()" data-astro-cid-rzz7zcz4>Sincronizza giacenze</button></div></div>${!isSuper && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`<div class="mb-5 grid gap-3 sm:grid-cols-4" aria-label="Indicatori principali" data-astro-cid-rzz7zcz4>${kpis.map((k) => renderTemplate`<div class="group rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900" data-astro-cid-rzz7zcz4><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500" data-astro-cid-rzz7zcz4>${k.label}</p><div class="flex items-center gap-3" data-astro-cid-rzz7zcz4><span class="text-xl" aria-hidden="true" data-astro-cid-rzz7zcz4>${k.icon}</span><p class="mt-1 text-xl font-bold text-slate-900 dark:text-white" data-astro-cid-rzz7zcz4>${k.value}</p></div></div>`)}</div><div class="mb-5 grid gap-3 sm:grid-cols-2" data-astro-cid-rzz7zcz4><div class="rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900" data-astro-cid-rzz7zcz4><h2 class="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200" data-astro-cid-rzz7zcz4>📉 Stock basso</h2>${lowStock.length === 0 ? renderTemplate`<p class="text-xs text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>Tutti i prodotti sono in stock.</p>` : renderTemplate`<div class="space-y-2" data-astro-cid-rzz7zcz4>${lowStock.slice(0, 6).map((p) => renderTemplate`<div class="flex justify-between items-center border-t border-slate-100 pt-2 text-xs dark:border-slate-700" data-astro-cid-rzz7zcz4><span class="font-medium text-slate-700 truncate pr-2 dark:text-slate-300" data-astro-cid-rzz7zcz4>${p.name}</span><span class="shrink-0 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-600 dark:bg-red-900/40 dark:text-red-300" data-astro-cid-rzz7zcz4>${p.stock} pz</span></div>`)}</div>`}</div><div class="rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900" data-astro-cid-rzz7zcz4><h2 class="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200" data-astro-cid-rzz7zcz4>🧾 Ultimi ordini</h2>${recentOrders.length === 0 ? renderTemplate`<p class="text-xs text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>Nessun ordine.</p>` : renderTemplate`<div class="overflow-x-auto" data-astro-cid-rzz7zcz4><table class="min-w-full text-xs" data-astro-cid-rzz7zcz4><thead data-astro-cid-rzz7zcz4><tr data-astro-cid-rzz7zcz4><th class="py-2 text-left font-semibold uppercase tracking-wide text-slate-400" data-astro-cid-rzz7zcz4>#</th><th class="py-2 text-left font-semibold uppercase tracking-wide text-slate-400" data-astro-cid-rzz7zcz4>Cliente</th><th class="py-2 text-right font-semibold uppercase tracking-wide text-slate-400" data-astro-cid-rzz7zcz4>Art.</th><th class="py-2 text-right font-semibold uppercase tracking-wide text-slate-400" data-astro-cid-rzz7zcz4>Totale</th><th class="py-2 text-right font-semibold uppercase tracking-wide text-slate-400" data-astro-cid-rzz7zcz4>Stato</th></tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-700" data-astro-cid-rzz7zcz4>${recentOrders.map((o) => {
		const meta = statusMeta[o.status] ?? {
			label: o.status,
			cls: ""
		};
		return renderTemplate`<tr class="dark:text-slate-300" data-astro-cid-rzz7zcz4><td class="py-2 text-[.7rem] text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>#$${o.id}</td><td class="py-2 font-medium text-slate-700 dark:text-slate-300" data-astro-cid-rzz7zcz4>${o.user?.email ?? "—"}</td><td class="py-2 text-right text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>${orderQty(o.items)}</td><td class="py-2 text-right font-medium text-slate-900 dark:text-white" data-astro-cid-rzz7zcz4>${formatPrice(o.total)} €</td><td class="py-2 text-right" data-astro-cid-rzz7zcz4><span${addAttribute("rounded-full px-2 py-0.5 text-[.65rem] font-semibold " + (o.status === "PENDING" ? "bg-amber-500 text-white" : o.status === "PAID" ? "bg-emerald-600 text-white" : o.status === "SHIPPED" ? "bg-blue-600 text-white" : "bg-slate-500 text-white"), "class")} data-astro-cid-rzz7zcz4>${meta.label}</span></td></tr>`;
	})}</tbody></table></div>`}</div></div><div class="rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900" data-astro-cid-rzz7zcz4><h2 class="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200" data-astro-cid-rzz7zcz4>💹 Vendite per categoria</h2>${categorySalesArr.length === 0 ? renderTemplate`<p class="text-xs text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>Nessuna vendita registrata.</p>` : renderTemplate`<div class="space-y-2" data-astro-cid-rzz7zcz4>${categorySalesArr.map(([cat, amt]) => renderTemplate`<div data-astro-cid-rzz7zcz4><div class="flex justify-between text-xs mb-1 dark:text-slate-300" data-astro-cid-rzz7zcz4><span data-astro-cid-rzz7zcz4>${cat}</span><strong class="font-medium text-slate-900 dark:text-white" data-astro-cid-rzz7zcz4>${formatPrice(amt)} €</strong></div><div class="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700" data-astro-cid-rzz7zcz4><span class="block h-1.5 rounded-full bg-gradient-to-r from-violet-600 to-purple-400"${addAttribute({ width: maxCatSale ? amt / maxCatSale * 100 + "%" : "0%" }, "style")} data-astro-cid-rzz7zcz4></span></div></div>`)}</div>`}</div>` })}`}${isSuper && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`<details id="newProductForm" class="rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900"${addAttribute(!!editing, "open")} data-astro-cid-rzz7zcz4><summary class="cursor-pointer text-xs font-semibold text-slate-600 select-none dark:text-slate-300" data-astro-cid-rzz7zcz4>${editing ? `Modifica prodotto #${editing.id}` : "Nuovo prodotto"}</summary><form method="post" action="/admin/products" data-astro-cid-rzz7zcz4><input type="hidden" name="editId"${addAttribute(editing ? String(editing.id) : "", "value")} data-astro-cid-rzz7zcz4><div class="grid grid-cols-3 gap-2" data-astro-cid-rzz7zcz4><input type="text" name="name" required${addAttribute(editing ? editing.name : "", "value")} placeholder="Nome prodotto *" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4><input type="number" step="0.01" name="price" required${addAttribute(editing ? String(Number(editing.price)) : "", "value")} placeholder="Prezzo *" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4><input type="number" name="minStock" required${addAttribute(editing ? String(editing.minStock ?? 0) : "0", "value")} placeholder="Min. stock *" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4></div><div class="grid grid-cols-5 gap-2 mt-3" data-astro-cid-rzz7zcz4><select name="categoryId" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4><option value="" data-astro-cid-rzz7zcz4>— categoria —</option>${categories.map((c) => renderTemplate`<option${addAttribute(String(c.id), "value")}${addAttribute(editing && editing.categoryId === c.id, "selected")} data-astro-cid-rzz7zcz4>${c.name}</option>`)}</select><select name="brandId" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4><option value="" data-astro-cid-rzz7zcz4>— marca —</option>${brands.map((b) => renderTemplate`<option${addAttribute(String(b.id), "value")}${addAttribute(editing && editing.brandId === b.id, "selected")} data-astro-cid-rzz7zcz4>${b.name}</option>`)}</select><select name="supplierId" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4><option value="" data-astro-cid-rzz7zcz4>— fornitore —</option>${suppliers.map((s) => renderTemplate`<option${addAttribute(String(s.id), "value")}${addAttribute(editing && editing.supplierId === s.id, "selected")} data-astro-cid-rzz7zcz4>${s.name}</option>`)}</select><input type="text" name="ean"${addAttribute(editing ? editing.ean ?? "" : "", "value")} placeholder="EAN (es. 6958947142991)" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4><input type="text" name="ecigImageUrl"${addAttribute(editing ? editing.ecigImageUrl ?? "" : "", "value")} placeholder="URL immagine ECIG360" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4></div><div class="mt-3" data-astro-cid-rzz7zcz4><h4 class="mb-2 text-[.7rem] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500" data-astro-cid-rzz7zcz4>Giacenza per negozio</h4><div class="grid gap-2 sm:grid-cols-3" data-astro-cid-rzz7zcz4>${stores.map((s) => {
		const inv = editing?.inventory?.find((i) => i.ecigId === s.ecigId);
		return renderTemplate`<div data-astro-cid-rzz7zcz4><label class="block text-xs text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>${s.name}</label><input type="number"${addAttribute(`stock-${s.ecigId}`, "name")}${addAttribute(inv?.stock ?? "", "value")} placeholder="—" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4></div>`;
	})}</div></div><div class="flex flex-wrap gap-2 mt-3" data-astro-cid-rzz7zcz4><button type="submit" class="rounded-lg bg-blue-600 px-3 py-[7px] text-xs font-semibold text-white hover:bg-blue-700 active:scale-[.98] transition" data-astro-cid-rzz7zcz4>${editing ? "Salva" : "Aggiungi"}</button><button type="button" onclick="resetProductForm()" class="rounded-lg bg-slate-300 px-3 py-[7px] text-xs font-semibold text-slate-800 hover:bg-slate-400 active:scale-[.98] transition" data-astro-cid-rzz7zcz4>Chiudi</button></div></form></details><div class="mt-4 overflow-x-auto rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900" data-astro-cid-rzz7zcz4><div class="mb-3 px-0 pt-0" data-astro-cid-rzz7zcz4><input id="ricercaProdotti" type="search" placeholder="Cerca per nome, id o categoria…" class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4></div><div id="normalTable" class="overflow-x-auto rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900" data-astro-cid-rzz7zcz4><table class="w-full text-left text-xs" data-astro-cid-rzz7zcz4><thead data-astro-cid-rzz7zcz4><tr class="border-b border-slate-200 font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500" data-astro-cid-rzz7zcz4><th class="px-3 py-2 w-12" data-astro-cid-rzz7zcz4>#</th><th class="px-3 py-2" data-astro-cid-rzz7zcz4>Prodotto</th><th class="px-3 py-2" data-astro-cid-rzz7zcz4>Categoria</th><th class="px-3 py-2 text-right" data-astro-cid-rzz7zcz4>Prezzo</th>${isSuper ? null : renderTemplate`<th class="px-3 py-2 text-right" data-astro-cid-rzz7zcz4>Giacenza</th>`}${stores.map((s) => renderTemplate`<th class="px-3 py-2 text-right"${addAttribute(s.name, "title")} data-astro-cid-rzz7zcz4>${s.name.slice(0, 6)}…</th>`)}<th class="px-3 py-2 text-right" data-astro-cid-rzz7zcz4>Totale</th><th class="px-3 py-2 w-24" data-astro-cid-rzz7zcz4>Azioni</th></tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-700" data-astro-cid-rzz7zcz4>${pagedProducts.map((p) => {
		const inv = invPerProduct.get(p.id);
		if (!inv) return null;
		const currentStock = inv.byStore[String(currentStoreEcigId)] ?? -1;
		return renderTemplate`<tr${addAttribute(currentStock >= 0 && currentStock <= (p.minStock ?? 0) ? "bg-red-50/60 dark:bg-red-900/20" : "", "class")}${addAttribute(`${p.id} ${p.name.toLowerCase()} ${(p.category?.name ?? "").toLowerCase()} ${(p.ecigReference || "").toLowerCase()} ${(p.ean || "").toLowerCase()}`, "data-search")} data-astro-cid-rzz7zcz4><td class="px-3 py-1.5 text-[.65rem] font-mono text-slate-400 dark:text-slate-500" data-astro-cid-rzz7zcz4>${p.id}</td><td class="px-3 py-1.5 font-medium text-slate-800 max-w-[240px] truncate dark:text-slate-300" data-astro-cid-rzz7zcz4>${p.name}</td><td class="px-3 py-1.5 text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>${p.category?.name ?? "—"}</td><td class="px-3 py-1.5 text-right font-medium text-slate-900 dark:text-white" data-astro-cid-rzz7zcz4>${formatPrice(p.price)} €</td>${currentStock >= 0 && renderTemplate`<td class="px-3 py-1.5 text-right" data-astro-cid-rzz7zcz4>${currentStock <= (p.minStock ?? 0) ? renderTemplate`<span class="rounded-full bg-red-100 px-2 py-0.5 text-[.6rem] font-semibold text-red-700 dark:bg-red-900/40 dark:text-red-300" data-astro-cid-rzz7zcz4>${currentStock}</span>` : renderTemplate`<span class="text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>${currentStock}</span>`}</td>`}${stores.map((s) => renderTemplate`<td class="px-3 py-1.5 text-right" data-astro-cid-rzz7zcz4>${(() => {
			const stock = inv.byStore[String(s.ecigId)] ?? 0;
			return stock <= (p.minStock ?? 0) ? renderTemplate`<span class="rounded-full bg-red-100 px-2 py-0.5 text-[.6rem] font-semibold text-red-700 dark:bg-red-900/40 dark:text-red-300" data-astro-cid-rzz7zcz4>${stock}</span>` : renderTemplate`<span class="text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>${stock}</span>`;
		})()}</td>`)}<td class="px-3 py-1.5 text-right font-semibold" data-astro-cid-rzz7zcz4>${inv.total}</td><td class="px-3 py-1.5 whitespace-nowrap" data-astro-cid-rzz7zcz4><a${addAttribute(`/admin/products?edit=${p.id}`, "href")} class="inline-flex items-center rounded-md bg-slate-100 px-2 py-[3px] text-[.6rem] font-semibold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600" aria-label="Modifica" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-astro-cid-rzz7zcz4><path d="M12 20h9" data-astro-cid-rzz7zcz4></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" data-astro-cid-rzz7zcz4></path></svg></a><form method="post" action="/admin/products" class="inline ml-1" data-astro-cid-rzz7zcz4><input type="hidden" name="deleteId"${addAttribute(p.id, "value")} data-astro-cid-rzz7zcz4><button type="submit" class="inline-flex items-center rounded-md bg-red-50 px-[3px] py-[2px] text-xs font-semibold text-red-500 transition hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400" aria-label="Elimina" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-astro-cid-rzz7zcz4><path d="M3 6h18" data-astro-cid-rzz7zcz4></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" data-astro-cid-rzz7zcz4></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" data-astro-cid-rzz7zcz4></path></svg></button></form></td></tr>`;
	})}</tbody></table></div><div id="searchResults" style="display:none;" class="mt-4 overflow-x-auto rounded-xl border border-blue-300 px-4 py-[1.15rem] transition dark:border-blue-600/40" data-astro-cid-rzz7zcz4><table class="w-full text-left text-xs" id="searchTable" data-astro-cid-rzz7zcz4><thead data-astro-cid-rzz7zcz4><tr class="border-b border-slate-200 font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400" data-astro-cid-rzz7zcz4><th class="px-3 py-2 w-12" data-astro-cid-rzz7zcz4>#</th><th class="px-3 py-2" data-astro-cid-rzz7zcz4>Prodotto</th><th class="px-3 py-2" data-astro-cid-rzz7zcz4>Categoria</th><th class="px-3 py-2 text-right" data-astro-cid-rzz7zcz4>Prezzo</th>${isSuper ? null : renderTemplate`<th class="px-3 py-2 text-right" data-astro-cid-rzz7zcz4>Giacenza</th>`}${stores.map((s) => renderTemplate`<th class="px-3 py-2 text-right"${addAttribute(s.name, "title")} data-astro-cid-rzz7zcz4>${s.name.slice(0, 6)}…</th>`)}<th class="px-3 py-2 text-right" data-astro-cid-rzz7zcz4>Totale</th><th class="px-3 py-2 w-24" data-astro-cid-rzz7zcz4>Azioni</th></tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-700" id="searchBody" data-astro-cid-rzz7zcz4></tbody></table><div class="mt-3 flex items-center justify-between text-xs text-blue-600 dark:text-blue-400" data-astro-cid-rzz7zcz4><span id="searchPageInfo" class="font-medium" data-astro-cid-rzz7zcz4>—</span><div id="searchPagination" class="flex gap-2" data-astro-cid-rzz7zcz4></div></div></div></div><div id="originalPagination" class="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4><span data-astro-cid-rzz7zcz4>${totalProducts} prodotti · pagina ${pageNum} di ${totalPages}</span><div class="flex gap-2" data-astro-cid-rzz7zcz4>${pageNum > 1 && renderTemplate`<a${addAttribute(`?page=${pageNum - 1}`, "href")} class="rounded border px-3 py-1 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700" data-astro-cid-rzz7zcz4>Prec</a>`}${pageNum < totalPages && renderTemplate`<a${addAttribute(`?page=${pageNum + 1}`, "href")} class="rounded border px-3 py-1 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700" data-astro-cid-rzz7zcz4>Succ</a>`}</div></div><div class="mt-4 rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900" data-astro-cid-rzz7zcz4><div class="mb-3 flex items-center justify-between" data-astro-cid-rzz7zcz4><h2 class="text-xs font-semibold text-slate-600 dark:text-slate-300" data-astro-cid-rzz7zcz4>Categorie</h2><button type="button" class="rounded-md bg-violet-600 px-2.5 py-[5px] text-xs font-semibold text-white transition hover:bg-violet-700" onclick="openCategoryModal()" aria-label="Nuova categoria" data-astro-cid-rzz7zcz4>Nuova</button></div>${categories.length === 0 ? renderTemplate`<p class="text-xs text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>Nessuna categoria.</p>` : renderTemplate`<div class="flex flex-wrap gap-2" data-astro-cid-rzz7zcz4>${categories.map((c) => renderTemplate`<span class="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-[4px] text-xs font-medium text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300" data-astro-cid-rzz7zcz4><span data-astro-cid-rzz7zcz4>${c.name}</span><span class="rounded-full bg-slate-200 dark:bg-slate-600 px-1.5 py-[1px] text-[.6rem] font-semibold text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>${products.filter((p) => p.categoryId === c.id).length}</span><button type="button" data-action="editCategory"${addAttribute(String(c.id), "data-id")}${addAttribute(c.name, "data-name")} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" aria-label="Modifica categoria" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-astro-cid-rzz7zcz4><path d="M12 20h9" data-astro-cid-rzz7zcz4></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" data-astro-cid-rzz7zcz4></path></svg></button><form method="post" action="/admin/products" data-astro-cid-rzz7zcz4><input type="hidden" name="categoryDeleteId"${addAttribute(String(c.id), "value")} data-astro-cid-rzz7zcz4><button class="text-slate-400 hover:text-red-600 dark:hover:text-red-400" type="submit" aria-label="Elimina categoria" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-astro-cid-rzz7zcz4><path d="M3 6h18" data-astro-cid-rzz7zcz4></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" data-astro-cid-rzz7zcz4></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" data-astro-cid-rzz7zcz4></path></svg></button></form></span>`)}</div>`}</div>` })}`}<div class="mt-4 rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900" data-astro-cid-rzz7zcz4><div class="mb-3 flex items-center justify-between" data-astro-cid-rzz7zcz4><h2 class="text-xs font-semibold text-slate-600 dark:text-slate-300" data-astro-cid-rzz7zcz4>Marchi</h2><button type="button" class="rounded-md bg-violet-600 px-2.5 py-[5px] text-xs font-semibold text-white transition hover:bg-violet-700" onclick="openBrandModal()" aria-label="Nuova marca" data-astro-cid-rzz7zcz4>Nuova</button></div>${brands.length === 0 ? renderTemplate`<p class="text-xs text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>Nessuna marca.</p>` : renderTemplate`<div class="flex flex-wrap gap-2" data-astro-cid-rzz7zcz4>${brands.map((b) => renderTemplate`<span class="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-[4px] text-xs font-medium text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300" data-astro-cid-rzz7zcz4><span data-astro-cid-rzz7zcz4>${b.name}</span><span class="rounded-full bg-slate-200 dark:bg-slate-600 px-1.5 py-[1px] text-[.6rem] font-semibold text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>${products.filter((p) => p.brandId === b.id).length}</span><button type="button" data-action="editBrand"${addAttribute(String(b.id), "data-id")}${addAttribute(b.name, "data-name")} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" aria-label="Modifica marca" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-astro-cid-rzz7zcz4><path d="M12 20h9" data-astro-cid-rzz7zcz4></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" data-astro-cid-rzz7zcz4></path></svg></button><button type="button" data-action="deleteBrand"${addAttribute(String(b.id), "data-id")} class="text-slate-400 hover:text-red-500 dark:hover:text-red-400" aria-label="Elimina marca" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-astro-cid-rzz7zcz4><path d="M18 6L6 18" data-astro-cid-rzz7zcz4></path><path d="m6 6 12 12" data-astro-cid-rzz7zcz4></path></svg></button></span>`)}</div>`}</div><div class="mt-4 rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900" data-astro-cid-rzz7zcz4><div class="mb-3 flex items-center justify-between" data-astro-cid-rzz7zcz4><h2 class="text-xs font-semibold text-slate-600 dark:text-slate-300" data-astro-cid-rzz7zcz4>Fornitori</h2><button type="button" class="rounded-md bg-violet-600 px-2.5 py-[5px] text-xs font-semibold text-white transition hover:bg-violet-700" onclick="openSupplierModal()" aria-label="Nuovo fornitore" data-astro-cid-rzz7zcz4>Nuova</button></div>${suppliers.length === 0 ? renderTemplate`<p class="text-xs text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>Nessun fornitore.</p>` : renderTemplate`<div class="flex flex-wrap gap-2" data-astro-cid-rzz7zcz4>${suppliers.map((s) => renderTemplate`<span class="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-[4px] text-xs font-medium text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300" data-astro-cid-rzz7zcz4><span data-astro-cid-rzz7zcz4>${s.name}</span><span class="rounded-full bg-slate-200 dark:bg-slate-600 px-1.5 py-[1px] text-[.6rem] font-semibold text-slate-500 dark:text-slate-400" data-astro-cid-rzz7zcz4>${products.filter((p) => p.supplierId === s.id).length}</span><button type="button" data-action="editSupplier"${addAttribute(String(s.id), "data-id")}${addAttribute(s.name, "data-name")} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" aria-label="Modifica fornitore" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-astro-cid-rzz7zcz4><path d="M12 20h9" data-astro-cid-rzz7zcz4></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" data-astro-cid-rzz7zcz4></path></svg></button><form method="post" action="/admin/products" data-astro-cid-rzz7zcz4><input type="hidden" name="supplierDeleteId"${addAttribute(String(s.id), "value")} data-astro-cid-rzz7zcz4><button class="text-slate-400 hover:text-red-600 dark:hover:text-red-400" type="submit" aria-label="Elimina fornitore" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" data-astro-cid-rzz7zcz4><path d="M3 6h18" data-astro-cid-rzz7zcz4></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" data-astro-cid-rzz7zcz4></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" data-astro-cid-rzz7zcz4></path></svg></button></form></span>`)}</div>`}</div><div id="supplierModal"${addAttribute("fixed inset-0 z-50 items-center justify-center bg-slate-900/50 backdrop-blur-sm" + (supplierModalOpen ? " flex" : " hidden"), "class")} data-astro-cid-rzz7zcz4><div class="relative w-full max-w-md rounded-2xl p-4 shadow-2xl sm:m-4" data-astro-cid-rzz7zcz4><button type="button" class="absolute right-3 top-2 text-lg text-slate-400 hover:text-slate-600" onclick="closeSupplierModal()" data-astro-cid-rzz7zcz4>×</button><h3 class="mb-3 text-base font-semibold text-slate-800 dark:text-white" data-astro-cid-rzz7zcz4>${editingSupplier ? "Modifica fornitore" : "Nuovo fornitore"}</h3><form method="post" action="/admin/products" data-astro-cid-rzz7zcz4><input type="hidden" id="supplierEditIdInput" name="supplierEditId"${addAttribute(editingSupplier ? String(editingSupplier.id) : "", "value")} data-astro-cid-rzz7zcz4><label class="block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500" data-astro-cid-rzz7zcz4>Nome</label><input type="text" id="supplierNameInput" name="supplierName"${addAttribute(editingSupplier ? editingSupplier.name : "", "value")} required class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4><button type="submit" class="mt-3 w-full rounded-lg bg-violet-600 px-3 py-[7px] text-xs font-semibold text-white transition hover:bg-violet-700" aria-label="Salva fornitore" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-astro-cid-rzz7zcz4><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" data-astro-cid-rzz7zcz4></path><path d="M17 21v-8H7v8" data-astro-cid-rzz7zcz4></path><path d="M7 3v5h8" data-astro-cid-rzz7zcz4></path></svg></button></form></div></div><div id="categoryModal"${addAttribute("fixed inset-0 z-50 items-center justify-center bg-slate-900/50 backdrop-blur-sm" + (categoryModalOpen ? " flex" : " hidden"), "class")} data-astro-cid-rzz7zcz4><div class="relative w-full max-w-md rounded-2xl p-4 shadow-2xl sm:m-4" data-astro-cid-rzz7zcz4><button type="button" class="absolute right-3 top-2 text-lg text-slate-400 hover:text-slate-600" onclick="closeCategoryModal()" data-astro-cid-rzz7zcz4>×</button><h3 class="mb-3 text-base font-semibold text-slate-800 dark:text-white" data-astro-cid-rzz7zcz4>${editingCategory ? "Modifica categoria" : "Nuova categoria"}</h3><form method="post" action="/admin/products" data-astro-cid-rzz7zcz4><input type="hidden" id="categoryEditIdInput" name="categoryEditId"${addAttribute(editingCategory ? String(editingCategory.id) : "", "value")} data-astro-cid-rzz7zcz4><label class="block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500" data-astro-cid-rzz7zcz4>Nome</label><input type="text" id="categoryNameInput" name="categoryName"${addAttribute(editingCategory ? editingCategory.name : "", "value")} required class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4><button type="submit" class="mt-3 w-full rounded-lg bg-violet-600 px-3 py-[7px] text-xs font-semibold text-white transition hover:bg-violet-700" aria-label="Salva categoria" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-astro-cid-rzz7zcz4><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" data-astro-cid-rzz7zcz4></path><path d="M17 21v-8H7v8" data-astro-cid-rzz7zcz4></path><path d="M7 3v5h8" data-astro-cid-rzz7zcz4></path></svg></button></form></div></div><div id="brandModal"${addAttribute("fixed inset-0 z-50 items-center justify-center bg-slate-900/50 backdrop-blur-sm hidden", "class")} data-astro-cid-rzz7zcz4><div class="relative w-full max-w-md rounded-2xl p-4 shadow-2xl sm:m-4" data-astro-cid-rzz7zcz4><button type="button" class="absolute right-3 top-2 text-lg text-slate-400 hover:text-slate-600" onclick="closeBrandModal()" data-astro-cid-rzz7zcz4>×</button><h3 class="mb-3 text-base font-semibold text-slate-800 dark:text-white" data-astro-cid-rzz7zcz4>${"Nuova marca"}</h3><form method="post" action="/admin/products" data-astro-cid-rzz7zcz4><input type="hidden" id="brandEditIdInput" name="brandEditId"${addAttribute("", "value")} data-astro-cid-rzz7zcz4><label class="block text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500" data-astro-cid-rzz7zcz4>Nome</label><input type="text" id="brandNameInput" name="brandName" required class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;" data-astro-cid-rzz7zcz4><button type="submit" class="mt-3 w-full rounded-lg bg-violet-600 px-3 py-[7px] text-xs font-semibold text-white transition hover:bg-violet-700" aria-label="Salva marca" data-astro-cid-rzz7zcz4><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-astro-cid-rzz7zcz4><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" data-astro-cid-rzz7zcz4></path><path d="M17 21v-8H7v8" data-astro-cid-rzz7zcz4></path><path d="M7 3v5h8" data-astro-cid-rzz7zcz4></path></svg></button></form></div></div><!-- Form nascosto per eliminare marca (usato da JS event delegation) --><form id="deleteBrandForm" method="post" action="/admin/products" style="display:none;" data-astro-cid-rzz7zcz4><input type="hidden" name="deleteBrandId" value="" data-astro-cid-rzz7zcz4></form><!-- Form nascosto per eliminare fornitore (usato da JS event delegation) --><form id="deleteSupplierForm" method="post" action="/admin/products" style="display:none;" data-astro-cid-rzz7zcz4><input type="hidden" name="supplierDeleteId" value="" data-astro-cid-rzz7zcz4></form><div id="store-id"${addAttribute(String(STORE_ID), "data-store-id")} data-astro-cid-rzz7zcz4></div><div id="searchStoresData" style="display:none" data-astro-cid-rzz7zcz4>$${JSON.stringify(stores.map((s) => ({
		ecigId: s.ecigId,
		id: s.id
	})))}</div><div id="searchIsSuperData" style="display:none" data-astro-cid-rzz7zcz4>$${String(isSuper)}</div><script>
  const SYNC_STORE_ID = Number(document.getElementById('store-id')?.dataset.storeId ?? 166);

  /* --- Event delegation (edit / delete per marche e categorie) --- */
  document.addEventListener('click', function(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = Number(btn.dataset.id);
    if (action === 'editCategory') { window.editCategory(id, btn.dataset.name); }
    else if (action === 'editBrand') { window.editBrand(id, btn.dataset.name); }
    else if (action === 'deleteBrand') { deleteBrand(id); }
    else if (action === 'editSupplier') { window.editSupplier(id, btn.dataset.name); }
    else if (action === 'deleteSupplier') { deleteSupplier(id); }
    else if (action === 'deleteCategory') { /* già gestito dal <form> inline */ }
  });

  function deleteBrand(id) {
    const f = document.getElementById('deleteBrandForm');
    if (!f) return;
    f.querySelector('[name="deleteBrandId"]').value = String(id);
    f.submit();
  }

  async function syncProducts() {
    const btn = document.querySelector('button[onclick="syncProducts()"]');
    if (btn) { btn.disabled = true; btn.textContent = "Sincronizzazione in corso..."; }

    try {
      const res = await fetch('/api/sync-products', { method: 'POST' });
      const data = await res.json();

      if (data.success && data.details) {
        const rows = data.details.map(d => \`\${d.name ?? "Store "+d.storeId}: +\${d.created} creati, \${d.updated} aggiornati\`).join('\\n');
        alert(\`Cataloghi sincronizzati:\\n\\n\${rows}\\n\\nTotale: \${data.created} nuovi, \${data.updated} aggiornati.\`);
      } else {
        alert(data.error ?? "Errore sconosciuto");
      }
    } catch (e) { alert("Errore di rete: " + e); }
    finally { if (btn) { btn.disabled = false; btn.textContent = "Sincronizza cataloghi"; } }
  }

  async function syncStock() {
    const btn = document.querySelector('button[onclick="syncStock()"]');
    if (btn) { btn.disabled = true; btn.textContent = "Sincronizzazione giacenze..."; }

    try {
      const res = await fetch('/api/sync-stock', { method: 'POST' });
      const data = await res.json();

      if (data.success) alert(\`Giacenze sincronizzate: \${data.count} prodotti.\`);
      else alert(data.error ?? "Errore sconosciuto");
    } catch (e) { alert("Errore di rete: " + e); }
    finally { if (btn) { btn.disabled = false; btn.textContent = "Sincronizza giacenze"; } }
  }

  window.syncProducts = syncProducts;
  window.syncStock = syncStock;

  /* --- Ricerca AJAX: chiama /api/search-products e sostituisce il tbody.
     Quando la ricerca è vuota, si ritorna alla tabella server-rendered normale. --- */
  let _searchTimer = null;
  const PAGE_SIZE = 20;

  let _searchPage = 1;
  const isSuper = window._searchIsSuper !== undefined ? window._searchIsSuper : false;

  const searchInput = document.getElementById('ricercaProdotti');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(_searchTimer);
      const q = searchInput.value.trim();

      if (!q) {
        const normalTable = document.getElementById('normalTable');
        const sr = document.getElementById('searchResults');
        if (sr) sr.style.display = 'none';
        _doShowNormal();
        sessionStorage.removeItem('_searchQ');
        return;
      }

      _searchPage = 1;

      _searchTimer = setTimeout(async () => {
        try {
          const res = await fetch(\`/api/search-products?q=\${encodeURIComponent(q)}&page=1\`);
          const data = await res.json();

          if (data.success) {
            renderSearchResults(data.products, data.pagination, data.stores || [], data.currentEcigId ?? null);
            const sr = document.getElementById('searchResults');
            if (sr) sr.style.display = '';
            const normalTable = document.getElementById('normalTable');
            if (normalTable) normalTable.style.display = 'none';
            const pager = document.getElementById('originalPagination');
            if (pager) pager.style.display = 'none';
            sessionStorage.setItem('_searchQ', q);
          } else {
            alert(data.error ?? 'Errore di ricerca');
            if (searchInput) searchInput.value = '';
          }
        } catch (e) {
          const text = await e?.response?.text?.() || String(e);
          alert(\`Errore di rete:\\n\\n\${text.slice(0, 300)}\`);
          if (searchInput) searchInput.value = '';
        }
      }, 300);
    });

    const savedQ = sessionStorage.getItem('_searchQ');
    if (savedQ) {
      searchInput.value = savedQ;
      const savedPage = Number(sessionStorage.getItem('_searchPage')) || 1;
      loadSearchPage(savedPage, savedQ);
    }
  }

  function _doShowNormal() {
    const normalTable = document.getElementById('normalTable');
    if (normalTable) normalTable.style.display = '';
    const pager = document.getElementById('originalPagination');
    if (pager) pager.style.display = '';
  }

  async function loadSearchPage(page, q) {
    try {
      const res = await fetch(\`/api/search-products?q=\${encodeURIComponent(q)}&page=\${page}\`);
      const data = await res.json();
      if (data.success) {
        renderSearchResults(data.products, data.pagination, data.stores || [], data.currentEcigId ?? null);
        const sr = document.getElementById('searchResults');
        if (sr) sr.style.display = '';
        const pager = document.getElementById('originalPagination');
        if (pager) pager.style.display = 'none';
      } else {
        alert(data.error ?? 'Errore di ricerca');
      }
    } catch (e) { alert('Errore di rete: ' + e); }
  }

  function renderSearchResults(products, pagination, stores, currentEcigId) {
    const tbody = document.getElementById('searchBody');
    if (!tbody) return;

    const fmt = (p) => { const n = Number(p); return Number.isFinite(n) ? n.toFixed(2) : String(p); };
    const storedValues = (stores && stores.length > 0) ? stores : window._searchStores;

    let html = '';
    if (products.length === 0) {
      const colspan = (isSuper || currentEcigId == null) ? (4 + storedValues.length + 2) : (5 + storedValues.length + 2);
      html = \`<tr><td colspan="\${colspan}" class="py-6 text-center text-slate-500 dark:text-slate-400">Nessun prodotto trovato.</td></tr>\`;
    } else {
      for (const p of products) {
        const invMap = Object.fromEntries((p.inventory || []).map(i => [String(i.ecigId), i.stock]));
        let total = 0, curStock = -1;
        for (const s of storedValues) { const v = invMap[String(s.ecigId)] ?? 0; total += v; }

        const id = p.id || 0;
        const curEcigId = !isSuper ? (currentEcigId ?? -1) : -1;
        curStock = invMap[String(curEcigId)] ?? -1;

        const rowClass = !isSuper && curStock >= 0 && curStock <= (p.minStock ?? 0)
          ? 'bg-red-50/60 dark:bg-red-900/20' : '';

        html += \`<tr class="\${rowClass}">
          <td class="px-3 py-1.5 text-[.65rem] font-mono text-slate-400 dark:text-slate-500">\${id}</td>
          <td class="px-3 py-1.5 font-medium text-slate-800 max-w-[240px] truncate dark:text-slate-300">\${p.name}</td>
          <td class="px-3 py-1.5 text-slate-500 dark:text-slate-400">\${p.category?.name ?? '—'}</td>
          <td class="px-3 py-1.5 text-right font-medium text-slate-900 dark:text-white">\${fmt(p.price)} €</td>
          \${!isSuper ? (curStock >= 0 && curStock <= (p.minStock ?? 0)
            ? \`<td class="px-3 py-1.5 text-right"><span class="rounded-full bg-red-100 px-2 py-0.5 text-[.6rem] font-semibold text-red-700 dark:bg-red-900/40 dark:text-red-300">\${curStock}</span></td>\`
            : (curStock >= 0 ? \`<td class="px-3 py-1.5 text-right"><span class="text-slate-500 dark:text-slate-400">\${curStock}</span></td>\` : '')
          ) : ''}
          \${storedValues.map(s => { const stock = invMap[String(s.ecigId)] ?? 0; return (stock <= (p.minStock ?? 0))
            ? \`<td class="px-3 py-1.5 text-right"><span class="rounded-full bg-red-100 px-2 py-0.5 text-[.6rem] font-semibold text-red-700 dark:bg-red-900/40 dark:text-red-300">\${stock}</span></td>\`
            : \`<td class="px-3 py-1.5 text-right"><span class="text-slate-500 dark:text-slate-400">\${stock}</span></td>\`;
          }).join('')}
          <td class="px-3 py-1.5 text-right font-semibold">\${total}</td>
          <td class="px-3 py-1.5 whitespace-nowrap">
            <a href="/admin/products?edit=\${id}" class="inline-flex items-center rounded-md bg-slate-100 px-2 py-[3px] text-[.6rem] font-semibold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600" aria-label="Modifica">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </a>
            <form method="post" action="/admin/products" class="inline ml-1">
              <input type="hidden" name="deleteId" value="\${id}" />
              <button type="submit" class="inline-flex items-center rounded-md bg-red-50 px-[3px] py-[2px] text-xs font-semibold text-red-500 transition hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400" aria-label="Elimina">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </form>
          </td>
        </tr>\`;
      }
    }

    tbody.innerHTML = html;

    const srInfo = document.getElementById('searchPageInfo');
    if (srInfo) {
      srInfo.textContent = \`\${pagination.total} risultati · pagina \${_searchPage}/\${pagination.totalPages}\`;
    }

    const paginationEl = document.getElementById('searchPagination');
    if (paginationEl) {
      let buttons = '';
      const totalPages = pagination.totalPages || 1;
      if (pagination.page > 1) {
        buttons += \`<button onclick="window.__searchGo(\${pagination.page - 1})" class="rounded border px-3 py-1 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700">Prec</button>\`;
      }
      if (pagination.page < totalPages) {
        buttons += \`<button onclick="window.__searchGo(\${pagination.page + 1})" class="rounded border px-3 py-1 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700">Succ</button>\`;
      }
      paginationEl.innerHTML = buttons;
    }
  }

  window.__searchGo = function(page) {
    const q = sessionStorage.getItem('_searchQ') || '';
    _searchPage = page;
    loadSearchPage(page, q);
  };

  window.renderSearchResults = renderSearchResults;

  function resetProductForm() {
    const details = document.getElementById('newProductForm');
    if (details) details.open = false;
    const url = new URL(window.location.href);
    url.searchParams.delete('edit');
    window.history.replaceState(null, '', url.pathname + url.search);
    location.reload();
  }

  /* --- Modale Categoria (apri/chiudi/modifica) --- */
  window.editCategory = function(id, name) {
    const catIdInput = document.getElementById('categoryEditIdInput');
    if (catIdInput) { catIdInput.value = String(id); }
    const nameInput = document.getElementById('categoryNameInput');
    if (nameInput) { nameInput.value = name ?? ''; }
    const modal = document.getElementById('categoryModal');
    if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
  };

  function openCategoryModal() {
    const catIdInput = document.getElementById('categoryEditIdInput');
    if (catIdInput) { catIdInput.value = ''; }
    const nameInput = document.getElementById('categoryNameInput');
    if (nameInput) { nameInput.value = ''; }
    const modal = document.getElementById('categoryModal');
    if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
  }

  function closeCategoryModal() {
    const modal = document.getElementById('categoryModal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
  }

  /* --- Modale Marca (apri/chiudi/modifica) --- */
  window.editBrand = function(id, name) {
    const brandIdInput = document.getElementById('brandEditIdInput');
    if (brandIdInput) { brandIdInput.value = String(id); }
    const nameInput = document.getElementById('brandNameInput');
    if (nameInput) { nameInput.value = name ?? ''; }
    const modal = document.getElementById('brandModal');
    if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
  };

  function openBrandModal() {
    const brandIdInput = document.getElementById('brandEditIdInput');
    if (brandIdInput) { brandIdInput.value = ''; }
    const nameInput = document.getElementById('brandNameInput');
    if (nameInput) { nameInput.value = ''; }
    const modal = document.getElementById('brandModal');
    if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
  }

  function closeBrandModal() {
    const modal = document.getElementById('brandModal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
  }

  /* --- Modale Fornitore (apri/chiudi/modifica) --- */
  window.editSupplier = function(id, name) {
    const supIdInput = document.getElementById('supplierEditIdInput');
    if (supIdInput) { supIdInput.value = String(id); }
    const nameInput = document.getElementById('supplierNameInput');
    if (nameInput) { nameInput.value = name ?? ''; }
    const modal = document.getElementById('supplierModal');
    if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
  };

  function openSupplierModal() {
    const supIdInput = document.getElementById('supplierEditIdInput');
    if (supIdInput) { supIdInput.value = ''; }
    const nameInput = document.getElementById('supplierNameInput');
    if (nameInput) { nameInput.value = ''; }
    const modal = document.getElementById('supplierModal');
    if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
  }

  function closeSupplierModal() {
    const modal = document.getElementById('supplierModal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
  }

  function deleteSupplier(id) {
    const f = document.getElementById('deleteSupplierForm');
    if (!f) return;
    f.querySelector('[name="supplierDeleteId"]').value = String(id);
    f.submit();
  }

  window.editSupplier = editSupplier;
  window.editBrand = editBrand;
<\/script></main>`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/products.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/products.astro";
var $$url = "/admin/products";
// \0virtual:astro:page:src/pages/admin/products@_@astro
var page = () => products_exports;
export { page };
