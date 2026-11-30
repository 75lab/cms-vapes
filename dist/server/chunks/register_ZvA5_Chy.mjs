import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import bcrypt from "bcryptjs";
// src/pages/register.astro
var register_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Register,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Register = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Register;
	const { request } = Astro;
	if (request.method === "GET") return new Response(null, {
		status: 302,
		headers: { Location: "/" }
	});
	const body = await request.json();
	const password = String(body?.password ?? "");
	const nome = (body?.nome ?? "").toString().trim();
	const cognome = (body?.cognome ?? "").toString().trim();
	const telefono = (body?.telefono ?? "").toString().trim();
	const fidelityCard = (body?.fidelityCard ?? "").toString().trim();
	body?.storeId && Number(body.storeId);
	const generatedEmail = fidelityCard.toLowerCase().replace(/[^a-z0-9]/g, "") + "@19vapes.it";
	if (!password || !nome || !cognome || !telefono || !fidelityCard) return new Response(JSON.stringify({ error: "Tutti i campi sono obbligatori" }), { status: 400 });
	const passwordHash = await bcrypt.hash(password, 10);
	await prisma.user.create({ data: {
		email: generatedEmail,
		passwordHash,
		role: "USER",
		nome,
		cognome,
		telefono,
		fidelityCard,
		status: "PENDING"
	} });
	return new Response(JSON.stringify({ ok: true }), { status: 201 });
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/register.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/register.astro";
var $$url = "/register";
// \0virtual:astro:page:src/pages/register@_@astro
var page = () => register_exports;
export { page };
