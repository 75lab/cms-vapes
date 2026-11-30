import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, i as Fragment, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_CdfqH0Gd.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { n as isAdmin, t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
// src/pages/admin/pages.astro
var pages_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Pages,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Pages = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Pages;
	const { request, url } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	if (!auth || !isAdmin(auth.role)) return new Response("Admin richiesto", { status: "302" });
	const isSuper = auth.role === "SUPERADMIN";
	if (request.method === "POST") {
		const fd = await request.formData();
		const editId = String(fd.get("editId") ?? "").trim();
		const deleteId = String(fd.get("deleteId") ?? "").trim();
		const title = (fd.get("title") ?? "").toString().trim();
		const slugRaw = (fd.get("slug") ?? "").toString().trim();
		const bodyVal = (fd.get("body") ?? "").toString().trim() || null;
		if (deleteId) {
			try {
				await prisma.content.delete({ where: { id: Number(deleteId) } });
			} catch {}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/pages" }
			});
		}
		if (!title) return new Response(JSON.stringify({ error: "Titolo obbligatorio" }), { status: 400 });
		const slug = slugRaw || title.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
		if (editId) {
			if (await prisma.content.findFirst({ where: {
				slug,
				id: { not: Number(editId) }
			} })) return new Response(JSON.stringify({ error: "Slug già in uso" }), { status: 400 });
			await prisma.content.update({
				where: { id: Number(editId) },
				data: {
					title,
					slug,
					body: bodyVal
				}
			});
		} else {
			if (await prisma.content.findFirst({ where: {
				slug,
				type: "PAGE"
			} })) return new Response(JSON.stringify({ error: "Slug già in uso" }), { status: 400 });
			await prisma.content.create({ data: {
				authorId: auth.sub,
				type: "PAGE",
				title,
				slug,
				body: bodyVal
			} });
		}
		return new Response(null, {
			status: 303,
			headers: { Location: "/admin/pages" }
		});
	}
	const pages = await prisma.content.findMany({
		where: { type: "PAGE" },
		orderBy: { createdAt: "desc" },
		select: {
			id: true,
			title: true,
			slug: true,
			body: true,
			createdAt: true
		}
	});
	const pagesJson = JSON.stringify(pages.map((p) => ({
		id: p.id,
		title: p.title,
		slug: p.slug,
		body: p.body ?? "",
		createdAt: p.createdAt.toISOString()
	}))).replace("</", "<\\/");
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Pagine",
		"auth": auth
	})}${maybeRenderHead($$result)}<div class="mx-auto max-w-5xl px-3 py-6 sm:px-4 sm:py-[1.2rem]"><div class="mb-5 flex items-end justify-between sm:mb-6"><h1 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Pagine</h1><p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">${isSuper ? "Gestione pagine statiche del CMS. Sempre visibili, senza stato di pubblicazione." : "Le tue pagine statiche nel CMS."}</p></div>${isSuper && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`<div id="pagineRoot" hidden>${pagesJson}</div><details id="newPageForm" class="rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900"><summary class="cursor-pointer text-xs font-semibold text-slate-600 select-none dark:text-slate-300" id="formSummary">Nuova pagina</summary><form method="post" action="/admin/pages"><input type="hidden" name="editId" id="fieldEditId"><div class="grid grid-cols-2 gap-x-3 gap-y-2 mt-3"><input type="text" name="title" id="fieldTitle" placeholder="Titolo *" required class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="slug" id="fieldSlug" placeholder="Slug (opzionale)" class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><textarea name="body" id="fieldBody" placeholder="Corpo della pagina (opzionale)" rows="5" class="mt-3 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></textarea><div class="flex flex-wrap gap-2 mt-3"><button type="submit" class="rounded-lg bg-blue-600 px-3 py-[7px] text-xs font-semibold text-white hover:bg-blue-700 active:scale-[.98] transition">Aggiungi</button><button type="button" onclick="resetPageForm()" class="rounded-lg bg-slate-300 px-3 py-[7px] text-xs font-semibold text-slate-800 hover:bg-slate-400 active:scale-[.98] transition">Chiudi</button></div></form></details>` })}`}<h2 class="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Elenco pagine (${pages.length})</h2>${pages.length === 0 ? renderTemplate`<div class="rounded-xl border border-slate-200 px-4 py-[1.15rem] text-xs text-slate-500 dark:border-slate-700/60 dark:bg-slate-900">Nessuna pagina.</div>` : renderTemplate`<div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700/60"><div class="mb-3 px-4 pt-3"><input id="ricercaPagine" type="search" placeholder="Cerca per titolo, slug o data…" class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><table class="w-full text-left text-xs"><thead class="text-[.65rem] font-semibold uppercase tracking-wide text-slate-400"><tr><th class="px-3 py-2 text-left">Titolo</th><th class="px-3 py-2 text-left">Slug</th><th class="px-3 py-2 text-left">Data creazione</th>${isSuper ? renderTemplate`<th class="px-3 py-2 text-right"></th>` : null}</tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-700">${pages.map((p) => renderTemplate`<tr${addAttribute(`${p.id} ${p.title.toLowerCase()} ${p.slug.toLowerCase()} ${p.createdAt.toISOString()}`.toLowerCase(), "data-search")} class="dark:text-slate-300"><td class="px-3 py-1.5 font-medium text-slate-800 dark:text-white">${p.title}</td><td class="px-3 py-1.5 text-slate-600 dark:text-slate-400">${p.slug}</td><td class="px-3 py-1.5 text-slate-500 dark:text-slate-400">${p.createdAt.toISOString().slice(0, 10)}</td>${isSuper && renderTemplate`<td class="px-3 py-1.5 text-right"><button type="button" class="rounded-md bg-slate-100 px-2 py-[3px] text-[.6rem] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300"${addAttribute(p.id, "data-edit-id")} title="Modifica"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></button><form method="post" action="/admin/pages" class="inline"><input type="hidden" name="deleteId"${addAttribute(String(p.id), "value")}><button class="rounded-md bg-red-600 px-2 py-[3px] text-[.6rem] font-semibold text-white hover:bg-red-700" type="submit" title="Elimina"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M8 6V4a2 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></form></td>`}</tr>`)}</tbody></table></div>`}</div><script>
const rootEl = document.getElementById("pagineRoot");
let pagesData = [];

if (rootEl && rootEl.textContent.trim()) {
  try { pagesData = JSON.parse(rootEl.textContent); } catch {}
}

function resetPageForm() {
  const form = document.getElementById("newPageForm");
  if (!form) return;
  form.removeAttribute("open");
  document.getElementById("fieldEditId").value = "";
  document.getElementById("fieldTitle").value = "";
  document.getElementById("fieldSlug").value = "";
  document.getElementById("fieldBody").value = "";
}

function populatePageForm(p) {
  const form = document.getElementById("newPageForm");
  if (!form) return;
  form.setAttribute("open", "");
  document.getElementById("fieldEditId").value = String(p.id);
  document.getElementById("fieldTitle").value = p.title;
  document.getElementById("fieldSlug").value = p.slug || "";
  document.getElementById("fieldBody").value = p.body ?? "";
}

document.addEventListener("click", (e) => {
  const editBtn = e.target.closest("[data-edit-id]");
  if (editBtn) {
    const id = Number(editBtn.dataset.editId);
    const data = pagesData.find(p => p.id === id);
    if (data) populatePageForm(data);
  }
});

const ricercaInput = document.getElementById("ricercaPagine");
if (ricercaInput) {
  ricercaInput.addEventListener("input", () => {
    const q = (ricercaInput.value || "").toLowerCase();
    document.querySelectorAll("[data-search]").forEach(row => {
      const match = row.dataset.search.includes(q);
      row.style.display = match ? "" : "none";
    });
  });
}
<\/script>`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/pages.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/pages.astro";
var $$url = "/admin/pages";
// \0virtual:astro:page:src/pages/admin/pages@_@astro
var page = () => pages_exports;
export { page };
