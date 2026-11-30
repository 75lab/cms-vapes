import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_CdfqH0Gd.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { r as isSuperAdmin, t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
import { c as listStores, d as updateAdmin, l as listUsers, r as createUser } from "./stores_DszI2_Yv.mjs";
import bcrypt from "bcryptjs";
// src/pages/admin/users.astro
var users_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Users,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Users = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Users;
	const { request } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	if (!auth || !isSuperAdmin(auth.role)) return new Response("Solo super admin", { status: 403 });
	const url = new URL(request.url);
	const editIdRaw = url.searchParams.get("edit");
	if (request.method === "POST") {
		const fd = await request.formData();
		const editId = String(fd.get("editId") ?? "").trim();
		const deleteId = String(fd.get("deleteId") ?? "").trim();
		const email = (fd.get("email") ?? "").toString().trim();
		const password = (fd.get("password") ?? "").toString().trim();
		const role = fd.get("role");
		const storeIdRaw = String(fd.get("storeId") ?? "").trim();
		const storeId = storeIdRaw ? Number(storeIdRaw) : null;
		if (deleteId) {
			try {
				await prisma.user.delete({ where: { id: Number(deleteId) } });
			} catch {}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/users" }
			});
		}
		if (!email) return new Response(JSON.stringify({ error: "Email obbligatoria" }), { status: 400 });
		const adminRole = role === "SUPERADMIN" ? "SUPERADMIN" : "ADMIN";
		if (!editId) {
			const pwd = password || Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(8))).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 12);
			await createUser({
				email,
				password: pwd,
				role: adminRole,
				storeId
			});
			return new Response(null, {
				status: 303,
				headers: {
					Location: "/admin/users?created=1",
					"X-Generated-Password": pwd
				}
			});
		}
		const data = {
			email,
			role: adminRole,
			storeId
		};
		if (password) data.passwordHash = await bcrypt.hash(password, 10);
		await updateAdmin(Number(editId), data);
		return new Response(null, {
			status: 303,
			headers: { Location: "/admin/users" }
		});
	}
	const users = await listUsers(auth);
	const stores = await listStores();
	let editing = null;
	let generatedPassword = "";
	if (editIdRaw) editing = await prisma.user.findUnique({
		where: { id: Number(editIdRaw) },
		include: { store: true }
	});
	if (url.searchParams.get("created")) generatedPassword = request.headers.get("x-generated-password") ?? "";
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Amministratori",
		"auth": auth
	})}${maybeRenderHead($$result)}<div class="mx-auto max-w-5xl px-3 py-6 sm:px-4 sm:py-[1.2rem]"><!-- Header --><div class="mb-5 flex items-end justify-between sm:mb-6"><h1 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Amministratori</h1><p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Gestisci tutti gli amministratori (ADMIN e SUPERADMIN) di ogni punto de vendita.</p></div><!-- Form novo/modifica amministratore (collapsible, stile prodotti) --><details id="newUserForm" class="rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900"${addAttribute(!!editing, "open")}><summary class="cursor-pointer text-xs font-semibold text-slate-600 select-none dark:text-slate-300">${editing ? `Modifica amministratore #${editing.id}` : "Novo amministratore"}</summary><form method="post" action="/admin/users"><input type="hidden" name="editId"${addAttribute(editing ? String(editing.id) : "", "value")}><div class="grid grid-cols-2 gap-2"><input type="email" name="email" required${addAttribute(editing ? editing.email : "", "value")} placeholder="Email *" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="password" name="password"${addAttribute(editing ? "lascia vuoto per no cambiare" : "Lascia vuoto pe generarne n'âtra", "placeholder")} class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800" style="box-sizing:border-box;"></div><div class="grid grid-cols-2 gap-2 mt-3"><select name="role" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white" style="box-sizing:border-box;"><option value="">— ruoło —</option><option value="ADMIN"${addAttribute(editing ? editing.role === "ADMIN" : true, "selected")}>Admin</option><option value="SUPERADMIN"${addAttribute(editing && editing.role === "SUPERADMIN", "selected")}>Super admin</option></select><select name="storeId" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white" style="box-sizing:border-box;"><option value="">— nessuno —</option>${stores.map((s) => renderTemplate`<option${addAttribute(String(s.id), "value")}${addAttribute(editing && editing.storeId === s.id, "selected")}>${s.name}${s.city ? ` (${s.city})` : ""}</option>`)}</select></div><div class="flex flex-wrap gap-2 mt-3"><button type="submit" class="rounded-lg bg-blue-600 px-3 py-[7px] text-xs font-semibold text-white hover:bg-blue-700 active:scale-[.98] transition">${editing ? "Salva" : "Aggiungi"}</button><button type="button" onclick="resetUserForm()" class="rounded-lg bg-slate-300 px-3 py-[7px] text-xs font-semibold text-slate-800 hover:bg-slate-400 active:scale-[.98] transition">Chiudi</button></div></form></details><script>
    function resetUserForm() {
      const details = document.getElementById('newUserForm');
      if (details) details.open = false;
      const url = new URL(window.location.href);
      url.searchParams.delete('edit');
      window.history.replaceState(null, '', url.pathname + url.search);
      location.reload();
    }
    window.resetUserForm = resetUserForm;
  <\/script>${generatedPassword && renderTemplate`<div class="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-[1.15rem] text-xs font-medium text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950 dark:text-emerald-300">Password generata per il nuovo amministratore: <strong>${generatedPassword}</strong></div>`}<!-- Elenco amministratori --><h2 class="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Elenco amministratori (${users.length})</h2>${users.length === 0 ? renderTemplate`<div class="rounded-xl border border-slate-200 px-4 py-[1.15rem] text-xs text-slate-500 dark:border-slate-700/60 dark:bg-slate-900">Nessun amministratore.</div>` : renderTemplate`<div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700/60"><table class="w-full text-left text-xs"><thead class="text-[.65rem] font-semibold uppercase tracking-wide text-slate-400"><tr><th class="px-3 py-2 text-left">Email</th><th class="px-3 py-2 text-left">Ruolo</th><th class="px-3 py-2 text-left">Store</th><th class="px-3 py-2 text-left">Registro</th><th class="px-3 py-2 text-right"></th></tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-700">${users.map((u) => renderTemplate`<tr class="dark:text-slate-300"><td class="px-3 py-1.5 font-medium text-slate-900 dark:text-white">${u.email}</td><td class="px-3 py-1.5"><span${addAttribute(u.role === "SUPERADMIN" ? "badge super" : "badge admin", "class")}>${u.role}</span></td><td class="px-3 py-1.5 text-slate-600 dark:text-slate-400">${u.store?.name ?? renderTemplate`<span class="text-slate-400 dark:text-slate-500">—</span>`}</td><td class="px-3 py-1.5 text-slate-600 dark:text-slate-400">${u.createdAt.toISOString().slice(0, 10)}</td><td class="px-3 py-1.5 text-right"><a${addAttribute(`/admin/users?edit=${u.id}`, "href")} class="inline-flex items-center rounded-md bg-slate-100 px-2 py-[3px] text-[.6rem] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300" aria-label="Modifica amministratore"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></a><form method="post" action="/admin/users" class="inline"><input type="hidden" name="deleteId"${addAttribute(String(u.id), "value")}><button class="inline-flex items-center rounded-md bg-red-600 px-2 py-[3px] text-[.6rem] font-semibold text-white hover:bg-red-700" type="submit" aria-label="Elimina amministratore"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></form></td></tr>`)}</tbody></table></div>`}</div>`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/users.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/users.astro";
var $$url = "/admin/users";
// \0virtual:astro:page:src/pages/admin/users@_@astro
var page = () => users_exports;
export { page };
