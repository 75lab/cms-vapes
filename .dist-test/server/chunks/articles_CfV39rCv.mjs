import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, i as Fragment, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_BO5uXjUS.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { n as isAdmin, t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
// src/pages/admin/articles.astro
var articles_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Articles,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Articles = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Articles;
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
		const publishedRaw = fd.get("published");
		const published = typeof publishedRaw === "string" && publishedRaw !== "" ? true : false;
		if (deleteId) {
			try {
				await prisma.content.delete({ where: { id: Number(deleteId) } });
			} catch {}
			return new Response(null, {
				status: 303,
				headers: { Location: "/admin/articles" }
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
					body: bodyVal,
					published
				}
			});
		} else {
			if (await prisma.content.findFirst({ where: {
				slug,
				type: "ARTICLE"
			} })) return new Response(JSON.stringify({ error: "Slug già in uso" }), { status: 400 });
			await prisma.content.create({ data: {
				authorId: auth.sub,
				type: "ARTICLE",
				title,
				slug,
				body: bodyVal,
				published
			} });
		}
		return new Response(null, {
			status: 303,
			headers: { Location: "/admin/articles" }
		});
	}
	const articles = await prisma.content.findMany({
		where: { type: "ARTICLE" },
		orderBy: { createdAt: "desc" },
		select: {
			id: true,
			title: true,
			slug: true,
			published: true,
			createdAt: true
		}
	});
	const articlesJson = JSON.stringify(articles.map((a) => ({
		id: a.id,
		title: a.title,
		slug: a.slug,
		published: a.published,
		createdAt: a.createdAt.toISOString()
	}))).replace("</", "<\\/");
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Articoli",
		"auth": auth
	})}${maybeRenderHead($$result)}<div class="mx-auto max-w-5xl px-3 py-6 sm:px-4 sm:py-[1.2rem]"><div class="mb-5 flex items-end justify-between sm:mb-6"><h1 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Articoli</h1><p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">${isSuper ? "Gestione articoli del CMS. Puoi crearli, modificarli e pubblicarli." : "I tuoi articoli nel CMS."}</p></div>${isSuper && renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`<div id="articoliRoot" hidden>${articlesJson}</div><details id="newArticleForm" class="rounded-xl border border-slate-200 px-4 py-[1.15rem] transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900"><summary class="cursor-pointer text-xs font-semibold text-slate-600 select-none dark:text-slate-300" id="formSummary">Nuovo articolo</summary><form method="post" action="/admin/articles"><input type="hidden" name="editId" id="fieldEditId"><div class="grid grid-cols-2 gap-x-3 gap-y-2 mt-3"><input type="text" name="title" id="fieldTitle" placeholder="Titolo *" required class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"><input type="text" name="slug" id="fieldSlug" placeholder="Slug (opzionale)" class="mt-0 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><textarea name="body" id="fieldBody" placeholder="Corpo dell'articolo (opzionale)" rows="5" class="mt-3 w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></textarea><label class="flex items-center gap-2 mt-3 text-xs font-medium text-slate-700 dark:text-slate-300"><input type="checkbox" name="published" id="fieldPublished" class="rounded border-slate-300 text-blue-600 focus:ring-blue-500 dark:border-slate-600"> Pubblicato</label><div class="flex flex-wrap gap-2 mt-3"><button type="submit" class="rounded-lg bg-blue-600 px-3 py-[7px] text-xs font-semibold text-white hover:bg-blue-700 active:scale-[.98] transition">Aggiungi</button><button type="button" onclick="resetArticleForm()" class="rounded-lg bg-slate-300 px-3 py-[7px] text-xs font-semibold text-slate-800 hover:bg-slate-400 active:scale-[.98] transition">Chiudi</button></div></form></details>` })}`}<h2 class="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Elenco articoli (${articles.length})</h2>${articles.length === 0 ? renderTemplate`<div class="rounded-xl border border-slate-200 px-4 py-[1.15rem] text-xs text-slate-500 dark:border-slate-700/60 dark:bg-slate-900">Nessun articolo.</div>` : renderTemplate`<div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700/60"><div class="mb-3 px-4 pt-3"><input id="ricercaArticoli" type="search" placeholder="Cerca per titolo, slug o data…" class="w-full rounded-lg border border-slate-200 px-2.5 py-[6px] text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" style="box-sizing:border-box;"></div><table class="w-full text-left text-xs"><thead class="text-[.65rem] font-semibold uppercase tracking-wide text-slate-400"><tr><th class="px-3 py-2 text-left">Titolo</th><th class="px-3 py-2 text-left">Slug</th><th class="px-3 py-2 text-left">Pubblicato</th><th class="px-3 py-2 text-left">Data</th>${isSuper ? renderTemplate`<th class="px-3 py-2 text-right"></th>` : null}</tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-700">${articles.map((a) => renderTemplate`<tr${addAttribute(`${a.id} ${a.title.toLowerCase()} ${a.slug.toLowerCase()} ${a.createdAt.toISOString()}`.toLowerCase(), "data-search")} class="dark:text-slate-300"><td class="px-3 py-1.5 font-medium text-slate-800 dark:text-white">${a.title}</td><td class="px-3 py-1.5 text-slate-600 dark:text-slate-400">${a.slug}</td><td class="px-3 py-1.5">${a.published ? renderTemplate`<span class="rounded-full bg-emerald-600 px-2 py-0.5 text-[.6rem] font-semibold text-white">Pubblicato</span>` : renderTemplate`<span class="rounded-full bg-amber-500 px-2 py-0.5 text-[.6rem] font-semibold text-white">Bozza</span>`}</td><td class="px-3 py-1.5 text-slate-500 dark:text-slate-400">${a.createdAt.toISOString().slice(0, 10)}</td>${isSuper && renderTemplate`<td class="px-3 py-1.5 text-right"><button type="button" class="rounded-md bg-slate-100 px-2 py-[3px] text-[.6rem] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300"${addAttribute(a.id, "data-edit-id")} title="Modifica"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></button><form method="post" action="/admin/articles" class="inline"><input type="hidden" name="deleteId"${addAttribute(String(a.id), "value")}><button class="rounded-md bg-red-600 px-2 py-[3px] text-[.6rem] font-semibold text-white hover:bg-red-700" type="submit" title="Elimina"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M8 6V4a2 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></form></td>`}</tr>`)}</tbody></table></div>`}</div><script>
const rootEl = document.getElementById("articoliRoot");
let articlesData = [];

if (rootEl && rootEl.textContent.trim()) {
  try { articlesData = JSON.parse(rootEl.textContent); } catch {}
}

function resetArticleForm() {
  const form = document.getElementById("newArticleForm");
  if (!form) return;
  form.removeAttribute("open");
  document.getElementById("fieldEditId").value = "";
  document.getElementById("fieldTitle").value = "";
  document.getElementById("fieldSlug").value = "";
  document.getElementById("fieldBody").value = "";
  document.getElementById("fieldPublished").checked = false;
}

function populateArticleForm(a) {
  const form = document.getElementById("newArticleForm");
  if (!form) return;
  form.setAttribute("open", "");
  document.getElementById("fieldEditId").value = String(a.id);
  document.getElementById("fieldTitle").value = a.title;
  document.getElementById("fieldSlug").value = a.slug || "";
  // body and published would need to be stored in JSON too — for now just title/slug
  document.getElementById("fieldPublished").checked = a.published;
}

document.addEventListener("click", (e) => {
  const editBtn = e.target.closest("[data-edit-id]");
  if (editBtn) {
    const id = Number(editBtn.dataset.editId);
    const data = articlesData.find(a => a.id === id);
    if (data) populateArticleForm(data);
  }
});

// Ricerca live sulla tabella
const ricercaInput = document.getElementById("ricercaArticoli");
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
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/articles.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/articles.astro";
var $$url = "/admin/articles";
// \0virtual:astro:page:src/pages/admin/articles@_@astro
var page = () => articles_exports;
export { page };
