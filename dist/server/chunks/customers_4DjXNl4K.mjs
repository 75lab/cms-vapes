import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, i as Fragment, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import { t as renderScript } from "./script_FNssRQoD.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_CdfqH0Gd.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { n as isAdmin, t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
import { c as listStores, f as updateCustomer, s as listCustomers, t as createCustomer } from "./stores_DszI2_Yv.mjs";
import bcrypt from "bcryptjs";
// src/pages/admin/customers.astro
var customers_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Customers,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Customers = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Customers;
	const { request } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	if (!auth || !isAdmin(auth.role)) return new Response("Admin richiesto", { status: "302" });
	const isSuper = auth.role === "SUPERADMIN";
	const url = new URL(request.url);
	if (request.method === "POST" && isSuper) {
		const fd = await request.formData();
		const editId = String(fd.get("editId") ?? "").trim();
		const deleteId = String(fd.get("deleteId") ?? "").trim();
		const email = (fd.get("email") ?? "").toString().trim();
		const password = (fd.get("password") ?? "").toString().trim();
		const storeIdRaw = String(fd.get("storeId") ?? "").trim();
		const storeId = storeIdRaw ? Number(storeIdRaw) : null;
		const nome = (fd.get("nome") ?? "").toString().trim();
		const cognome = (fd.get("cognome") ?? "").toString().trim();
		const telefono = (fd.get("telefono") ?? "").toString().trim();
		const fidelityCard = (fd.get("fidelityCard") ?? "").toString().trim() || void 0;
		const statusRaw = (fd.get("status") ?? "").toString().trim();
		const status = [
			"PENDING",
			"APPROVED",
			"REJECTED"
		].includes(statusRaw) ? statusRaw : void 0;
		const setStatusId = String(fd.get("setStatusId") ?? "").trim();
		if (setStatusId) {
			const newStatus = fd.get("newStatus")?.toString() === "REJECTED" ? "REJECTED" : "APPROVED";
			try {
				await prisma.user.update({
					where: { id: Number(setStatusId) },
					data: { status: newStatus }
				});
			} catch {}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/customers" }
			});
		}
		if (deleteId) {
			try {
				await prisma.user.delete({ where: { id: Number(deleteId) } });
			} catch {}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/customers" }
			});
		}
		if (!email) return new Response(JSON.stringify({ error: "Email obbligatoria" }), { status: 400 });
		if (!editId) {
			const pwd = password || Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(8))).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 12);
			await createCustomer({
				email,
				password: pwd,
				storeId,
				nome,
				cognome,
				telefono,
				fidelityCard,
				status
			});
			return new Response(null, {
				status: 303,
				headers: {
					Location: "/admin/customers?created=1",
					"X-Generated-Password": pwd
				}
			});
		}
		const data = {
			email,
			storeId,
			nome,
			cognome,
			telefono,
			fidelityCard,
			status
		};
		if (password) data.passwordHash = await bcrypt.hash(password, 10);
		await updateCustomer(Number(editId), data);
		return new Response(null, {
			status: 303,
			headers: { Location: "/admin/customers" }
		});
	}
	const customers = await listCustomers(auth);
	const stores = await listStores();
	const customersJson = JSON.stringify(customers.map((u) => ({
		id: u.id,
		email: u.email,
		nome: u.nome ?? null,
		cognome: u.cognome ?? null,
		telefono: u.telefono ?? null,
		storeId: u.storeId ?? null,
		fidelityCard: u.fidelityCard ?? null,
		status: u.status ?? "PENDING"
	}))).replace("</", "<\\/");
	const generatedPassword = url.searchParams.get("created") ? request.headers.get("x-generated-password") ?? "" : "";
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Clienti",
		"auth": auth
	})}${maybeRenderHead($$result)}<div class="mx-auto max-w-5xl px-3 py-6 sm:px-4 sm:py-[1.2rem]"><!-- Header --><div class="mb-5 flex items-end justify-between sm:mb-6"><h1 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Clienti</h1><p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">${isSuper ? "Tutti i clienti di ogni punto de vendita. Puoi crearli, modificarli e assegnarli a uno store." : "Clienti del tuo store."}</p></div>${isSuper && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`<!-- dati clienti per la modale (letti dal client come testo) --><div id="clientiRoot" hidden>${customersJson}</div><details id="newCustomerForm" class="rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900"><summary class="cursor-pointer text-xs font-semibold text-slate-600 select-none dark:text-slate-300" id="formSummary">Novo cliente</summary><form method="post" action="/admin/customers"><input type="hidden" name="editId" id="fieldEditId"><div class="grid grid-cols-2 gap-x-3 gap-y-2 mt-3"><input type="text" name="nome" id="fieldNome" placeholder="Nome" class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="cognome" id="fieldCognome" placeholder="Cognome" class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="email" name="email" id="fieldEmail" required placeholder="Email *" class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="telefono" id="fieldTelefono" placeholder="Telefono" class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><div class="grid grid-cols-3 gap-x-3 gap-y-2 mt-3"><input type="text" name="fidelityCard" id="fieldFidelityCard" placeholder="Cod. card fidelità" class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><select name="status" id="fieldStatus" class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white" style="box-sizing:border-box;"><option value="PENDING">In attesa</option><option value="APPROVED">Approvato</option><option value="REJECTED">Respinto</option></select></div><input type="password" name="password" id="fieldPassword" placeholder="Lascia vuoto per generarne una" class="mt-3 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800" style="box-sizing:border-box;"><select name="storeId" id="fieldStoreId" class="mt-3 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white" style="box-sizing:border-box;"><option value="">— nessuno —</option>${stores.map((s) => renderTemplate`<option${addAttribute(String(s.id), "value")}>${s.name}${s.city ? ` (${s.city})` : ""}</option>`)}</select><div class="flex flex-wrap gap-2 mt-3"><button type="submit" class="rounded-lg bg-blue-600 px-3 py-[7px] text-xs font-semibold text-white hover:bg-blue-700 active:scale-[.98] transition">Aggiungi</button><button type="button" onclick="resetCustomerForm()" class="rounded-lg bg-slate-300 px-3 py-[7px] text-xs font-semibold text-slate-800 hover:bg-slate-400 active:scale-[.98] transition">Chiudi</button></div></form></details>` })}`}${generatedPassword && renderTemplate`<div class="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-[1.15rem] text-xs font-medium text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950 dark:text-emerald-300">Password generata per il nuovo cliente: <strong>${generatedPassword}</strong></div>`}<h2 class="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Elenco clienti (${customers.length})</h2>${customers.length === 0 ? renderTemplate`<div class="rounded-xl border border-slate-200 px-4 py-[1.15rem] text-xs text-slate-500 dark:border-slate-700/60 dark:bg-slate-900">Nessun cliente.</div>` : renderTemplate`<div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700/60"><div class="mb-3 px-4 pt-3"><input id="ricercaClienti" type="search" placeholder="Cerca per nome, cognome, email, telefono o id…" class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><table class="w-full text-left text-xs"><thead class="text-[.65rem] font-semibold uppercase tracking-wide text-slate-400"><tr><th class="px-3 py-2 text-left">Nome</th><th class="px-3 py-2 text-left">Cognome</th><th class="px-3 py-2 text-left">Email</th><th class="px-3 py-2 text-left">Telefono</th><th class="px-3 py-2 text-left">Fidelity Card</th><th class="px-3 py-2 text-left">Status</th><th class="px-3 py-2 text-left">Store</th><th class="px-3 py-2 text-left">Data di registrazione</th>${isSuper ? renderTemplate`<th class="px-3 py-2 text-right"></th>` : null}</tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-700">${customers.map((u) => renderTemplate`<tr${addAttribute(`${u.id} ${u.email} ${u.nome ?? ""} ${u.cognome ?? ""} ${u.telefono ?? ""} ${u.store?.name ?? ""}`.toLowerCase(), "data-search")} class="dark:text-slate-300"><td class="px-3 py-1.5 font-medium text-slate-800 dark:text-white">${u.nome || renderTemplate`<span class="text-slate-400">—</span>`}</td><td class="px-3 py-1.5 font-medium text-slate-800 dark:text-white">${u.cognome || renderTemplate`<span class="text-slate-400">—</span>`}</td><td class="px-3 py-1.5 text-slate-600 dark:text-slate-400">${u.email}</td><td class="px-3 py-1.5 text-slate-600 dark:text-slate-400">${u.telefono || renderTemplate`<span class="text-slate-400">—</span>`}</td><td class="px-3 py-1.5 text-slate-600 dark:text-slate-400">${u.fidelityCard || renderTemplate`<span class="text-slate-400">—</span>`}</td><td class="px-3 py-1.5">${u.status === "PENDING" ? renderTemplate`<span class="rounded-full bg-amber-500 px-2 py-0.5 text-[.6rem] font-semibold text-white">In attesa</span>` : u.status === "APPROVED" ? renderTemplate`<span class="rounded-full bg-emerald-600 px-2 py-0.5 text-[.6rem] font-semibold text-white">Approvato</span>` : u.status === "REJECTED" ? renderTemplate`<span class="rounded-full bg-red-600 px-2 py-0.5 text-[.6rem] font-semibold text-white">Respinto</span>` : renderTemplate`<span class="text-slate-400 dark:text-slate-500">—</span>`}</td><td class="px-3 py-1.5 text-slate-500 dark:text-slate-400">${u.store?.name ?? renderTemplate`<span class="text-slate-400">—</span>`}</td><td class="px-3 py-1.5 text-slate-500 dark:text-slate-400">${u.createdAt.toISOString().slice(0, 10)}</td>${isSuper && renderTemplate`<td class="px-3 py-1.5 text-right"><button type="button" class="rounded-md bg-slate-100 px-2 py-[3px] text-[.6rem] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300"${addAttribute(u.id, "data-edit-id")} aria-label="Modifica cliente" title="Modifica"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></button>${u.status === "PENDING" && renderTemplate`<form method="post" action="/admin/customers" class="inline"><input type="hidden" name="setStatusId"${addAttribute(String(u.id), "value")}><input type="hidden" name="newStatus" value="APPROVED"><button class="rounded-md bg-emerald-600 px-2 py-[3px] text-[.6rem] font-semibold text-white hover:bg-emerald-700" type="submit" aria-label="Approva cliente" title="Approva"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg></button></form>`}${(u.status ?? "PENDING") !== "REJECTED" && renderTemplate`<form method="post" action="/admin/customers" class="inline"><input type="hidden" name="setStatusId"${addAttribute(String(u.id), "value")}><input type="hidden" name="newStatus" value="REJECTED"><button class="rounded-md bg-red-600 px-2 py-[3px] text-[.6rem] font-semibold text-white hover:bg-red-700" type="submit" aria-label="Respintare cliente" title="Respinta"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg></button></form>`}<form method="post" action="/admin/customers" class="inline"><input type="hidden" name="deleteId"${addAttribute(String(u.id), "value")}><button class="rounded-md bg-red-600 px-2 py-[3px] text-[.6rem] font-semibold text-white hover:bg-red-700" type="submit" aria-label="Elimina cliente" title="Elimina"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></form></td>`}</tr>`)}</tbody></table><p id="nessunRisultato" class="mx-4 mb-3 hidden rounded-xl border bg-red-50 px-3 py-[1.15rem] text-xs font-medium text-red-700 dark:border-red-800/60 dark:bg-red-950">Nessun cliente corrispondente.</p></div>`}</div>${renderScript($$result, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/customers.astro?astro&type=script&index=0&lang.ts")}`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/customers.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/customers.astro";
var $$url = "/admin/customers";
// \0virtual:astro:page:src/pages/admin/customers@_@astro
var page = () => customers_exports;
export { page };
