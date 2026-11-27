import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_BO5uXjUS.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { r as isSuperAdmin, t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
import { c as listStores, n as createStore, p as updateStore } from "./stores_DszI2_Yv.mjs";
// src/pages/admin/stores.astro
var stores_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Stores,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Stores = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Stores;
	const { request } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	if (!auth || !isSuperAdmin(auth.role)) return new Response("Solo super admin", { status: 403 });
	const editIdRaw = new URL(request.url).searchParams.get("edit");
	if (request.method === "POST") {
		const fd = await request.formData();
		const editId = String(fd.get("editId") ?? "").trim();
		const deleteId = String(fd.get("deleteId") ?? "").trim();
		const name = (fd.get("name") ?? "").toString().trim();
		const city = (fd.get("city") ?? "").toString().trim();
		const phone = (fd.get("phone") ?? "").toString().trim() || null;
		const email = (fd.get("email") ?? "").toString().trim() || null;
		const address = (fd.get("address") ?? "").toString().trim() || null;
		const cap = (fd.get("cap") ?? "").toString().trim() || null;
		const ecigProvincia = (fd.get("ecigProvincia") ?? "").toString().trim() || null;
		const ecigPartitaIva = (fd.get("ecigPartitaIva") ?? "").toString().trim() || null;
		const ecigCodiceFiscale = (fd.get("ecigCodiceFiscale") ?? "").toString().trim() || null;
		if (deleteId) {
			const store = await prisma.store.findUnique({ where: { id: Number(deleteId) } });
			if (!store) return new Response(JSON.stringify({ error: "Store non trovato" }), { status: 404 });
			if (store.ecigId != null) {
				await prisma.storeInventory.deleteMany({ where: { ecigId: store.ecigId } });
				await prisma.product.updateMany({
					where: { storeId: store.ecigId },
					data: { storeId: null }
				});
			}
			await prisma.user.updateMany({
				where: { storeId: store.id },
				data: { storeId: null }
			});
			await prisma.storeHours.deleteMany({ where: { storeId: store.id } });
			await prisma.storeClosingDate.deleteMany({ where: { storeId: store.id } });
			await prisma.syncLog.deleteMany({ where: { storeId: store.id } });
			await prisma.store.delete({ where: { id: store.id } });
			return new Response(null, {
				status: 302,
				headers: { Location: "/admin/stores" }
			});
		} else if (!name) return new Response(JSON.stringify({ error: "Nome obbligatorio" }), { status: 400 });
		if (editId) {
			await updateStore(Number(editId), {
				name,
				city: city || null,
				phone,
				email,
				address,
				cap,
				ecigProvincia,
				ecigPartitaIva,
				ecigCodiceFiscale
			});
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/stores?edit=" + editId }
			});
		}
		await createStore({
			name,
			city: city || null,
			phone,
			email,
			address,
			cap,
			ecigProvincia,
			ecigPartitaIva,
			ecigCodiceFiscale
		});
		return new Response(null, {
			status: 303,
			headers: { Location: "/admin/stores" }
		});
	}
	const stores = await listStores();
	let editing = null;
	if (editIdRaw) editing = await prisma.store.findUnique({ where: { id: Number(editIdRaw) } });
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Store",
		"auth": auth
	})}${maybeRenderHead($$result)}<main class="mx-auto max-w-5xl px-3 py-6 sm:px-4 sm:py-[1.2rem]"><!-- Header --><div class="mb-5 flex items-end justify-between sm:mb-6"><h1 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Store — Punti di vendita</h1><p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Gestisci i punti de vendita. Super admin: vede tutti gli store, utenti e prodotti.</p></div><!-- Form novo/modifica store --><details id="newStoreForm" class="rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900"${addAttribute(!!editing, "open")}><summary class="cursor-pointer text-xs font-semibold text-slate-600 select-none dark:text-slate-300">${editing ? `Modifica store (#${editing.id})` : "Nuovo store"}</summary><form method="post" action="/admin/stores" class="grid grid-cols-4 gap-2 mt-3"><input type="hidden" name="editId"${addAttribute(editing ? String(editing.id) : "", "value")}><input type="text" name="name"${addAttribute(editing ? editing.name : "", "value")} required placeholder="Nome *" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="city"${addAttribute(editing ? editing.city : "", "value")} placeholder="Città (es. Milano)" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="phone"${addAttribute(editing ? editing.phone ?? "" : "", "value")} placeholder="+39..." class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="email" name="email"${addAttribute(editing ? editing.email ?? "" : "", "value")} placeholder="info@negozio.it" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="address"${addAttribute(editing ? editing.address ?? "" : "", "value")} placeholder="Via Roma 1" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="cap"${addAttribute(editing ? editing.cap ?? "" : "", "value")} placeholder="20100" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="ecigProvincia"${addAttribute(editing ? editing.ecigProvincia ?? "" : "", "value")} placeholder="MI" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="ecigPartitaIva"${addAttribute(editing ? editing.ecigPartitaIva ?? "" : "", "value")} placeholder="0123456789" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="ecigCodiceFiscale"${addAttribute(editing ? editing.ecigCodiceFiscale ?? "" : "", "value")} placeholder="RMGTTR92M28F061D" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><button type="submit" aria-label="Salva store" class="rounded-lg bg-blue-600 px-3 py-[7px] text-xs font-semibold text-white hover:bg-blue-700 active:scale-[.98] transition sm:col-span-2"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"></path><path d="M17 21v-8H7v8"></path><path d="M7 3v5h8"></path></svg></button><button type="button" class="rounded-lg bg-slate-300 px-3 py-[7px] text-xs font-semibold text-slate-800 hover:bg-slate-400 active:scale-[.98] transition" onclick="closeStoreForm()">Chiudi</button></form></details><!-- Elenco store con Sync --><h2 class="mb-3 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200"><span>Elenco store</span><button type="button" data-sync-btn class="rounded-lg bg-violet-600 px-2 py-[4px] text-[.6rem] font-semibold text-white hover:bg-violet-700 active:scale-[.98] transition" onclick="syncNegozi()">Sincronizza negozi (ECIG360)</button></h2>${stores.length === 0 ? renderTemplate`<div class="rounded-xl border border-slate-200 px-4 py-[1.15rem] text-xs text-slate-500 dark:border-slate-700/60 dark:bg-slate-900">Nessun store.</div>` : renderTemplate`<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${stores.map((s) => renderTemplate`<div class="group rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900"><div class="flex items-start justify-between gap-2"><div><p class="text-xs font-semibold text-slate-900 dark:text-white">${s.name}</p><p class="text-[.7rem] text-slate-500 dark:text-slate-400">${s.city ? s.city : "—"}</p></div><span class="shrink-0 rounded-full bg-slate-100 px-2 py-[3px] text-[.6rem] font-semibold text-slate-500 dark:bg-slate-700 dark:text-slate-400">${s._count.products} prodotti · ${s._count.users} utenti</span></div><div class="mt-3 flex items-center gap-2"><a${addAttribute(`/admin/stores?edit=${s.id}`, "href")} class="rounded-md bg-slate-100 px-2 py-[3px] text-[.6rem] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300" aria-label="Modifica store"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></a><form method="post" action="/admin/stores"><input type="hidden" name="deleteId"${addAttribute(String(s.id), "value")}><button class="rounded-md bg-red-600 px-2 py-[3px] text-[.6rem] font-semibold text-white hover:bg-red-700" type="submit" aria-label="Elimina store"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></form></div></div>`)}</div>`}</main><!-- Toast di feedback --><div id="sync-toast" class="fixed top-4 right-4 z-[100] rounded-lg px-4 py-3 text-xs font-medium shadow-lg transition-all duration-200" style="display:none;"><span class="toast-msg"></span></div><!-- Funzione di sincronizzazione --><script>  // ← runs in BOTH scopes, reads frontmatter STORE_ID via DOM
    const syncToast = (msg, type) => {  // type: 'success' | 'error'
      const el = document.getElementById('sync-toast');
      if (!el) return;
      const msgEl = el.querySelector('.toast-msg') || el;
      msgEl.textContent = msg;
      const colors = { success: 'bg-emerald-600 text-white', error: 'bg-red-600 text-white' };
      el.className = \`fixed top-4 right-4 z-[100] rounded-lg px-4 py-3 text-xs font-medium shadow-lg transition-all duration-200 \${colors[type] || colors.error}\`;
      el.style.display = 'block';
      setTimeout(() => { el.style.display = 'none'; }, 4000);
    };

    const syncNegozi = async () => {
      const btn = document.querySelector('[data-sync-btn]');
      if (btn) { btn.disabled = true; btn.innerHTML = '<svg class="animate-spin" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg> Sincronizzazione...'; }

      const res = await fetch('/api/sync-negozi', { method: 'POST' });
      const data = await res.json();

      if (btn) { btn.disabled = false; btn.innerHTML = 'Sincronizza negozi (ECIG360)'; }

      if (data.success) { syncToast(\`Negozi sincronizzati: \${data.count}.\`, 'success'); setTimeout(() => location.reload(), 2000); }
      else syncToast(data.error ?? "Errore sconosciuto", 'error');
    };

    /* --- Chiudi form store (identico a resetProductForm dei prodotti) --- */
    window.closeStoreForm = function() {
      const f = document.getElementById('newStoreForm');
      if (f) f.open = false;
      const url = new URL(window.location.href);
      url.searchParams.delete('edit');
      window.history.replaceState(null, '', url.pathname + url.search);
      location.reload();
    };

    window.syncNegozi = syncNegozi;
  <\/script>`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/stores.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/stores.astro";
var $$url = "/admin/stores";
// \0virtual:astro:page:src/pages/admin/stores@_@astro
var page = () => stores_exports;
export { page };
