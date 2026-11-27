import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_BO5uXjUS.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
// src/pages/login.astro
var login_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Login,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Login = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Login;
	const { request, url } = Astro;
	const returnTo = url.searchParams.get("returnTo") ?? "/";
	if (request.method === "POST") {
		const isJsonRequest = (request.headers.get("content-type") ?? "").includes("application/json");
		let fidelityCard = null;
		let password;
		if (isJsonRequest) {
			const body = await request.json();
			String(body?.email ?? "").trim();
			fidelityCard = body?.fidelityCard ?? null;
			password = String(body?.password ?? "");
		} else {
			const fd = await request.formData();
			(fd.get("email") ?? "").toString().trim();
			fidelityCard = fd.get("fidelityCard") ?? null;
			password = (fd.get("password") ?? "").toString();
		}
		if (!fidelityCard || !password) return new Response(JSON.stringify({ error: "Codice fidelità e password obbligatori" }), { status: 401 });
		const user = await prisma.user.findFirst({ where: { fidelityCard } });
		if (!user) return new Response(JSON.stringify({ error: "Credenziali non valide" }), { status: 401 });
		if (!await bcrypt.compare(password, user.passwordHash)) return new Response(JSON.stringify({ error: "Credenziali non valide" }), { status: 401 });
		if (user.role === "USER" && user.status !== "APPROVED") {
			const msg = user.status === "REJECTED" ? "Account respinto: contattare l'Amministrazione." : "Iscrizione in attesa di approvazione: contattare l'Amministrazione prima di accedere.";
			return new Response(JSON.stringify({ error: msg }), { status: 403 });
		}
		const token = jwt.sign({
			sub: user.id,
			email: user.email,
			role: user.role,
			storeId: user.storeId,
			nome: user.nome || "",
			cognome: user.cognome || ""
		}, process.env.JWT_SECRET, { expiresIn: "7d" });
		const headers = new Headers();
		headers.set("Set-Cookie", `token=${token}; HttpOnly; SameSite=Lax`);
		const location = user.role === "SUPERADMIN" ? "/admin" : returnTo;
		if (isJsonRequest) return new Response(JSON.stringify({
			ok: true,
			location
		}), {
			status: 200,
			headers
		});
		headers.set("Location", location);
		return new Response(null, {
			status: 303,
			headers
		});
	}
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, { "title": "Accedi" })}${maybeRenderHead($$result)}<div class="card"><h1>Accedi</h1><form method="post" action="/login"><input type="hidden" name="returnTo"${addAttribute(returnTo, "value")}><label>Codice fidelità<input type="text" name="fidelityCard" required></label><label>Password<input type="password" name="password" required></label><button class="btn" type="submit">Accedi</button></form><p><a href="/register">Nessun account? Registrati</a></p></div>`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/login.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/login.astro";
var $$url = "/login";
// \0virtual:astro:page:src/pages/login@_@astro
var page = () => login_exports;
export { page };
