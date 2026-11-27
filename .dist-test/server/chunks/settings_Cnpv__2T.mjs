import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Layout } from "./Layout_BO5uXjUS.mjs";
// src/pages/admin/settings.astro
var settings_exports = /* @__PURE__ */ __exportAll({
	default: () => $$Settings,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Settings = createComponent(($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Settings;
	const { auth } = Astro.props;
	return renderTemplate`${renderComponent($$result, "Layout", $$Layout, {
		"title": "Settings — 1.9.VAPES",
		"auth": auth
	}, { "default": ($$result) => renderTemplate`${maybeRenderHead($$result)}<div class="p-6"><h1 class="text-2xl font-bold text-slate-800 mb-4">Settings</h1><p class="text-slate-600">Pagina in fase di sviluppo.</p></div>` })}`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/settings.astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/admin/settings.astro";
var $$url = "/admin/settings";
// \0virtual:astro:page:src/pages/admin/settings@_@astro
var page = () => settings_exports;
export { page };
