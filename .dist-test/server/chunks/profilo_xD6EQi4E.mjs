import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_BO5uXjUS.mjs";
import { t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
// src/pages/profilo.astro
var profilo_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Profilo,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Profilo = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Profilo;
	const { request, form } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	if (!auth) return new Response("Non autenticato", { status: 401 });
	if (request.method === "POST") {
		const fd = await request.formData();
		const currentPw = fd.get("currentPw");
		if (currentPw) {
			const bcrypt = await import("bcryptjs");
			const newPw = fd.get("newPw");
			if (newPw !== fd.get("confirmPw")) return Astro.redirect("/profilo?pwerr=1");
			if (newPw.length < 6) return Astro.redirect("/profilo?pwerr=1");
			const user = await prisma.user.findUnique({ where: { id: auth.sub } });
			if (!user) return Astro.redirect("/profilo?pwerr=1");
			if (!await bcrypt.compare(currentPw, user.passwordHash)) return Astro.redirect("/profilo?pwerr=1");
			const hash = await bcrypt.hash(newPw, 10);
			await prisma.user.update({
				where: { id: auth.sub },
				data: { passwordHash: hash }
			});
			return Astro.redirect("/profilo?pw=1");
		}
		try {
			const nome = fd.get("nome");
			const cognome = fd.get("cognome");
			const telefono = fd.get("telefono");
			const email = fd.get("email") || auth.email;
			await prisma.user.update({
				where: { id: auth.sub },
				data: {
					nome,
					cognome,
					telefono,
					email
				}
			});
			return Astro.redirect("/profilo?saved=1");
		} catch {
			return Astro.redirect("/profilo?error=1");
		}
	}
	const isUser = auth.role === "USER";
	const profile = await prisma.user.findUnique({
		where: { id: auth.sub },
		select: {
			nome: true,
			cognome: true,
			telefono: true,
			fidelityCard: true
		}
	});
	const orders = isUser ? await prisma.order.findMany({
		where: { userId: auth.sub },
		include: { items: { include: { product: true } } },
		orderBy: { createdAt: "desc" }
	}) : [];
	const status = await prisma.user.findUnique({
		where: { id: auth.sub },
		select: { status: true }
	});
	const usp = new URL(request.url).searchParams;
	let msg = "";
	if (usp.get("saved") === "1") msg = "Dati aggiornati con successo.";
	else if (usp.get("error") === "1") msg = "Errore: impossibile aggiornare i dati.";
	else if (usp.get("pw") === "1") msg = "Password modificata con successo.";
	else if (usp.get("pwerr") === "1") msg = "Errore: password corrente non valida o password non corrispondenti.";
	const statusInfo = status?.status ? {
		PENDING: {
			label: "In attesa",
			color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
		},
		APPROVED: {
			label: "Approvato",
			color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
		},
		REJECTED: {
			label: "Respinto",
			color: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
		}
	}[status.status] : null;
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Profilo",
		"auth": auth
	})}${maybeRenderHead($$result)}<div class="mx-auto max-w-5xl px-3 py-6 sm:px-4 sm:py-8"><!-- Header: titolo + badge status --><div class="mb-5 flex items-end justify-between sm:mb-6"><div class="flex items-center gap-x-3"><h1 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Profilo</h1>${auth.role === "USER" && statusInfo ? renderTemplate`<span${addAttribute(`rounded-md px-2 py-[3px] text-xs font-semibold uppercase tracking-wider ${statusInfo.color}`, "class")}>${statusInfo.label}</span>` : null}</div></div><!-- Feedback message -->${msg && renderTemplate`<div${addAttribute(["mb-4 rounded-xl border px-4 py-2.5 text-sm font-medium", {
		"border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950 dark:text-emerald-300": usp.get("saved") === "1" || usp.get("pw") === "1",
		"border-red-300 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950 dark:text-red-300": usp.get("error") === "1" || usp.get("pwerr") === "1"
	}], "class:list")}>${msg}</div>`}<!-- Dati personali: form unico con bottone Salva --><section class="mb-5 mx-auto max-w-5xl rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600" aria-label="Dati personali"><form action="/profilo" method="post" class="grid gap-4 sm:grid-cols-3"><div><label class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Nome</label><input name="nome"${addAttribute(profile?.nome ?? "", "value")} maxlength="60" class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><div><label class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Cognome</label><input name="cognome"${addAttribute(profile?.cognome ?? "", "value")} maxlength="60" class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><div class="flex items-end justify-between gap-3"><div><label class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Telefono</label><input name="telefono"${addAttribute(profile?.telefono ?? "", "value")} maxlength="30" class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><button type="submit" class="rounded-lg bg-blue-600 px-3 py-[7px] text-xs font-semibold text-white hover:bg-blue-700 active:scale-[.98] transition">Salva</button></div><!-- Chiusura form --></form><div class="mt-4 mx-auto max-w-5xl grid gap-3 sm:grid-cols-2"><!-- FidelityCard (read-only, solo USER): usato come nome utente nel login -->${auth.role === "USER" && renderTemplate`<div class="rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">FidelityCard</p><input type="text"${addAttribute(profile?.fidelityCard ?? "", "value")} readonly class="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-[6px] text-sm font-medium text-slate-700 dark:bg-slate-800/50 dark:text-white" style="box-sizing:border-box;"><p class="mt-1 text-[.6rem] text-slate-400 dark:text-slate-500">Codice usato come nome utente al login (non modificabile)</p></div>`}<!-- Email (editabile) --><div class="rounded-xl border border-slate-200 px-3 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-600"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Email</p><input name="email"${addAttribute(auth.email, "value")} maxlength="120" class="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><!-- Chiusura grid --></div></section><!-- Sezione Cambia password: form separato con doppio controllo --><section class="mt-5 mx-auto max-w-5xl rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600" aria-label="Cambia password"><form action="/profilo" method="post" class="grid gap-3 sm:grid-cols-2"><div><label class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Password attuale</label><input name="currentPw" type="password" placeholder="Inserisci password attuale" required class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800" style="box-sizing:border-box;"></div><div><label class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Nuova password</label><input name="newPw" type="password" placeholder="Min. 6 caratteri" required minlength="6" class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800" style="box-sizing:border-box;"></div><div class="sm:col-span-2"><label class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Conferma nuova password</label><input name="confirmPw" type="password" placeholder="Ripeti nuova password" required minlength="6" class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800" style="box-sizing:border-box;"><p class="mt-1 text-[.6rem] text-slate-400 dark:text-slate-500">Le due password devono coincidere.</p></div><div class="mt-2 flex justify-end"><button type="submit" class="rounded-lg bg-violet-600 px-4 py-[7px] text-xs font-semibold text-white hover:bg-violet-700 active:scale-[.98] transition">Cambia password</button></div><!-- Chiusura form --></form></section>${isUser && renderTemplate`<section class="mx-auto mt-5 max-w-5xl rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600" aria-label="Storico ordini"><p class="text-[.7rem] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Storico ordini</p>${orders.length === 0 ? renderTemplate`<div class="mt-2 text-xs text-slate-400 dark:text-slate-500">Nessun ordine registrato.</div>` : renderTemplate`<ul class="mt-2 space-y-[5px] text-xs">${orders.slice(0, 8).map((o) => renderTemplate`<li class="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 dark:border-slate-700/40 dark:bg-slate-800"><span class="font-mono text-[.6rem] text-slate-400 dark:text-slate-500">#${o.id}</span><span class="rounded-md bg-slate-200 px-1.5 py-[2px] text-[.6rem] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-700 dark:text-slate-300">${o.status}</span><span class="ml-auto font-medium text-slate-800 dark:text-white">${o.total} €</span><span class="text-slate-400 dark:text-slate-500">${o.items.length} articoli</span></li>`)}</ul>`}</section>`}</div>`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/profilo.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/profilo.astro";
var $$url = "/profilo";
// \0virtual:astro:page:src/pages/profilo@_@astro
var page = () => profilo_exports;
export { page };
