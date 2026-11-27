import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import "./compiler_-rizrQ49.mjs";
// src/pages/logout.astro
var logout_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Logout,
	file: () => $$file,
	url: () => $$url
});
var $$Logout = createComponent(($$result, $$props, $$slots) => {
	const headers = new Headers();
	headers.set("Set-Cookie", "token=; HttpOnly; SameSite=Lax; Max-Age=0");
	headers.set("Location", "/");
	return new Response(null, {
		status: 303,
		headers
	});
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/logout.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/logout.astro";
var $$url = "/logout";
// \0virtual:astro:page:src/pages/logout@_@astro
var page = () => logout_exports;
export { page };
