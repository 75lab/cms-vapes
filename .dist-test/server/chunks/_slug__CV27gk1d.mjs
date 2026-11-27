import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { d as maybeRenderHead, g as addAttribute, i as Fragment, r as renderComponent, u as renderTemplate } from "./server_CnZAHtON.mjs";
import { t as createComponent } from "./astro-component_C0bCvhaB.mjs";
import { t as createAstro } from "./astro-global_kpI41dh1.mjs";
import "./compiler_-rizrQ49.mjs";
import { t as $$Frontend } from "./Frontend_BI6ZLVwP.mjs";
import { a as getProductByRef, r as formatPrice, s as productSlug } from "./products_BFuyc-56.mjs";
import { i as prisma } from "./db_BnmVzzAw.mjs";
import { t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
// src/pages/product/[slug].astro
var _slug__exports = /* @__PURE__ */ __exportAll({
	default: () => $$Slug,
	file: () => $$file,
	url: () => $$url
});
createAstro("https://astro.build");
var $$Slug = createComponent(async ($$result, $$props, $$slots) => {
	const Astro = $$result.createAstro($$props, $$slots);
	Astro.self = $$Slug;
	const { params, request } = Astro;
	const auth = getTokenFromCookie(request.headers.get("cookie") ?? void 0);
	const slug = String(params.slug);
	const product = await getProductByRef(slug);
	let resolvedProduct = product;
	if (!resolvedProduct) resolvedProduct = (await prisma.product.findMany({ include: {
		category: true,
		store: true,
		inventory: true
	} })).find((p) => productSlug(p) === slug);
	const finalProduct = resolvedProduct || {
		...product,
		category: null,
		store: null,
		inventory: []
	};
	if (!finalProduct || !finalProduct.id) return new Response("Prodotto non trovato", { status: 404 });
	const availableStock = finalProduct.inventory?.reduce((sum, inv) => sum + (inv.stock ?? 0), 0) || 0;
	const isOutOfStock = availableStock === 0;
	const clientEcigId = auth?.storeId ? (await prisma.store.findUnique({
		where: { id: auth.storeId },
		select: { ecigId: true }
	}))?.ecigId ?? null : null;
	const storeStock = clientEcigId && finalProduct.inventory ? finalProduct.inventory.find((inv) => inv.store.ecigId === clientEcigId)?.stock ?? 0 : 0;
	const qtyMax = storeStock > 0 ? storeStock : availableStock || 10;
	return renderTemplate`${renderComponent($$result, "Frontend", $$Frontend, {
		"title": finalProduct.name,
		"auth": auth
	}, { "default": async ($$result) => renderTemplate`${maybeRenderHead($$result)}<section class="max-w-7xl mx-auto px-4 py-8 sm:py-12"><div id="authStoreId"${addAttribute(String(clientEcigId ?? ""), "data-store-id")} hidden></div><nav class="flex items-center gap-2 text-sm text-white/50 mb-6"><a href="/" class="hover:text-brand-yellow transition-colors">Home</a><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i><a href="/prodotti" class="hover:text-brand-yellow transition-colors">Prodotti</a><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>${finalProduct.category ? renderTemplate`${renderComponent($$result, "Fragment", Fragment, {}, { "default": ($$result) => renderTemplate`<a${addAttribute(`/prodotti?category=${finalProduct.category.id}`, "href")} class="hover:text-brand-yellow transition-colors">${finalProduct.category.name}</a><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>` })}` : null}<span>${finalProduct.name}</span></nav><div class="grid md:grid-cols-2 gap-8"><div class="relative rounded-2xl overflow-hidden bg-zinc-900/40 border border-white/10"><div class="relative aspect-square overflow-hidden bg-[#1a1a1a]">${finalProduct.ecigImageUrl ? renderTemplate`<img id="mainImage"${addAttribute(finalProduct.ecigImageUrl, "src")}${addAttribute(finalProduct.name, "alt")} class="w-full h-full object-cover transition-transform duration-500 hover:scale-105">` : renderTemplate`<div class="w-full h-full flex items-center justify-center text-white/20"><i data-lucide="package" class="w-16 h-16"></i></div>`}</div>${finalProduct.gallery && finalProduct.gallery.length > 1 ? renderTemplate`<div class="flex gap-2 p-3 overflow-x-auto no-scrollbar">${finalProduct.gallery.map((img) => renderTemplate`<img${addAttribute(img.url, "src")} alt="" class="w-16 h-16 rounded-lg object-cover border-2 border-brand-yellow cursor-pointer hover:border-white/40 transition-colors" onclick="document.getElementById('mainImage').src=this.src; document.querySelectorAll('.thumb-active,.thumb-inactive')[0]?.dispatchEvent(new Event('click'))">`)}</div>` : null}${finalProduct.ecigImageUrl && renderTemplate`<span class="absolute top-4 left-4 bg-brand-yellow text-black text-xs font-semibold px-2.5 py-1.5 rounded-full">In Stock</span>`}${isOutOfStock && renderTemplate`<span class="absolute top-4 left-4 bg-red-500 text-white text-xs font-semibold px-2.5 py-1.5 rounded-full">Non disponibile</span>`}</div><div class="flex flex-col">${finalProduct.category && renderTemplate`<span class="text-brand-yellow text-xs font-semibold uppercase tracking-wider">${finalProduct.category.name}</span>`}<h1 class="mt-2 font-display text-4xl sm:text-5xl leading-[0.95]">${finalProduct.name}</h1><p class="mt-4 text-white/70">${finalProduct.description}</p>${finalProduct.description && renderTemplate`<div class="mt-6 rounded-xl bg-zinc-900/40 border border-white/10 p-5"><h3 class="font-semibold text-lg mb-4">Specifiche Tecniche</h3><div class="grid grid-cols-2 gap-x-6 gap-y-3 text-sm"><p class="text-white/40">Batteria</p><p class="font-medium">${finalProduct.description?.includes("2300") ? "2300mAh" : "—"}</p><p class="text-white/40">Potenza</p><p class="font-medium">${finalProduct.description?.includes("85W") ? "5-85W" : "—"}</p><p class="text-white/40">Display</p><p class="font-medium">${finalProduct.description?.includes("OLED") ? "OLED" : "—"}</p><p class="text-white/40">Resistenza</p><p class="font-medium">${finalProduct.description?.includes("1.4Ω") ? "1.4Ω" : "—"}</p></div></div>`}<div class="mt-6 flex items-center gap-4">${auth ? renderTemplate`<span class="font-display text-5xl text-brand-yellow" style="-webkit-text-stroke: 0.5px #000;">${formatPrice(finalProduct.price)} €</span>` : renderTemplate`<span class="text-white/30 text-sm italic">Prezzo riservato</span>`}</div>${auth ? isOutOfStock ? renderTemplate`<div class="mt-6 flex items-center justify-between rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3"><span class="text-red-400 text-sm font-semibold flex items-center gap-2"><i data-lucide="x-circle" class="w-4 h-4"></i> Prodotto non disponibile al ritiro in negozio</span></div>` : renderTemplate`<div class="mt-7 flex items-stretch gap-3"><div class="inline-flex items-center overflow-hidden rounded-full border border-white/20 w-max" role="group" aria-label="Quantità"><button id="qtyMinus" type="button" class="h-12 w-12 flex items-center justify-center hover:bg-brand-yellow/15 text-white transition-colors" aria-label="Diminuisce quantità"><i data-lucide="minus" class="w-4 h-4"></i></button><input id="qtyInput" type="text"${addAttribute(1, "value")}${addAttribute(1, "min")}${addAttribute(qtyMax, "max")} inputMode="numeric" class="h-12 w-14 text-center align-middle bg-brand-dark/40 text-white font-semibold text-sm focus:outline-none [appearance:none] [-moz-appearance:none]" aria-label="Quantità"><button id="qtyPlus" type="button" class="h-12 w-12 flex items-center justify-center hover:bg-brand-yellow/15 text-white transition-colors" aria-label="Aumenta quantità"><svg xmlns="http://www.w3.org/2000/svg"${addAttribute(16, "width")}${addAttribute(16, "height")} viewBox="0 0 24 24" fill="none" stroke="currentColor"${addAttribute(2, "strokeWidth")} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg></button></div><button id="prenotaBtn" type="button"${addAttribute(finalProduct.ecigReference ?? "", "data-ecig-ref")}${addAttribute(String(finalProduct.id), "data-product-id")}${addAttribute(finalProduct.name, "data-product-name")}${addAttribute(String(finalProduct.price), "data-product-price")}${addAttribute(finalProduct.ecigImageUrl || "/assets/frontend/imgs/boxmod.jpg", "data-product-img")} class="flex-1 min-w-0 h-11 px-6 inline-flex items-center justify-center gap-2 rounded-full bg-brand-yellow text-black font-semibold py-2.5 hover:bg-brand-gold transition-colors"><i data-lucide="store" class="w-5 h-5"></i> Prenota</button></div>` : renderTemplate`<div class="mt-6 flex items-center justify-between rounded-xl bg-brand-yellow/10 border border-brand-yellow/30 px-4 py-3"><span class="text-brand-yellow text-sm font-semibold flex items-center gap-2">&#x1F512; Effettua l'accesso per prenotare</span></div>`}${finalProduct.store && renderTemplate`<div class="mt-6 p-4 rounded-xl bg-zinc-900/30 border border-white/10"><p class="text-sm text-brand-yellow font-semibold flex items-center gap-2"><i data-lucide="map-pin" class="w-4 h-4"></i> Disponibile al ritiro in</p><p class="mt-1 text-white/70">${finalProduct.store.name} — ${finalProduct.store.address}</p>${!isOutOfStock && renderTemplate`<p class="mt-1 text-xs text-white/40">Disponibili ${availableStock} pezzi</p>`}</div>`}<div class="mt-6 space-y-3 text-sm text-white/60"><p class="flex items-center gap-2"><i data-lucide="truck" class="w-4 h-4 text-brand-yellow"></i> Ritiro in negozio gratuito</p><!--<p class="flex items-center gap-2"><i data-lucide="shield-check" class="w-4 h-4 text-brand-yellow"></i> Garanzia 2 anni</p>
        <p class="flex items-center gap-2"><i data-lucide="rotate-ccw" class="w-4 h-4 text-brand-yellow"></i> 30 giorni per il reso</p>--></div><div class="mt-12"><div id="productTabs" class="flex gap-0 border-b border-white/15">${finalProduct.description ? renderTemplate`<button class="tab-btn active pb-3 px-4 border-b-2 border-brand-yellow text-brand-yellow font-semibold">Descrizione</button>` : null}<button class="tab-btn pb-3 px-4 border-b-2 hover:text-brand-yellow transition-colors active border-brand-yellow text-brand-yellow">Scheda Tecnica</button></div>${finalProduct.description ? renderTemplate`<div id="tabDesc" class="tab-content py-6 text-white/70">${finalProduct.description}</div>` : null}<div id="tabSpec" class="tab-content py-6 text-white/70"><table class="w-full text-sm"><tbody><tr><td class="py-2 pr-6 text-white/40">Modello</td><td class="font-medium">${finalProduct.name}</td></tr><tr><td class="py-2 pr-6 text-white/40">Prezzo</td><td class="font-medium">${formatPrice(finalProduct.price)} €</td></tr><tr><td class="py-2 pr-6 text-white/40">Categoria</td><td class="font-medium">${finalProduct.category?.name || "Generale"}</td></tr><tr><td class="py-2 pr-6 text-white/40">Negozio</td><td class="font-medium">${(() => {
		const stores = finalProduct.inventory.filter((inv) => inv.store);
		return stores.map((inv, i) => renderTemplate`<span${addAttribute(i, "key")}>${inv.store.name}${" "}<span class="text-brand-yellow">(${inv.stock})</span>${i < stores.length - 1 ? " · " : ""}</span>`);
	})()}</td></tr></tbody></table></div><script>
            (() => {
              const btns = document.querySelectorAll(".tab-btn");
              const contents = document.querySelectorAll(".tab-content");

              btns.forEach((btn) => {
                btn.addEventListener("click", () => {
                  btns.forEach((b) =>
                    b.classList.remove(
                      "active",
                      "border-brand-yellow",
                      "text-brand-yellow",
                    ),
                  );
                  btns.forEach((b) =>
                    b.classList.add("border-transparent", "text-white/50"),
                  );
                  btn.classList.add(
                    "active",
                    "border-brand-yellow",
                    "text-brand-yellow",
                  );
                  btn.classList.remove("border-transparent", "text-white/50");
                  contents.forEach((c) => c.classList.add("hidden"));
                  const idx = Array.from(btns).indexOf(btn);
                  if (contents[idx]) contents[idx].classList.remove("hidden");
                });
              });

              const input = document.getElementById("qtyInput");
              const minus = document.getElementById("qtyMinus");
              const plus = document.getElementById("qtyPlus");

              if (input && minus && plus) {
                const updateInput = (val) => {
                  input.value = String(
                    Math.max(1, Math.min(Number(input.max), val)),
                  );
                };
                minus.addEventListener("click", () =>
                  updateInput(Number(input.value) - 1),
                );
                plus.addEventListener("click", () =>
                  updateInput(Number(input.value) + 1),
                );
                input.addEventListener("blur", () =>
                  updateInput(Number(input.value)),
                );

                // Aggiungi anche l'evento input per validare quando si digita manualmente
                input.addEventListener("input", () => {
                  const val = Number(input.value);
                  if (val < 1) input.value = "1";
                  if (val > Number(input.max)) input.value = input.max;
                });
              }

              const prenotaBtn = document.getElementById("prenotaBtn");
              if (prenotaBtn && input) {
                prenotaBtn.addEventListener("click", async () => {
                  const n = Number(input.value) || 1;
                  const ref = prenotaBtn.dataset.ecigRef ?? '';
                  if (ref) await addProductToCart(ref, n);
                });
              }

              async function addProductToCart(ref, qty) {
                const btn = document.getElementById("prenotaBtn");
                if (!ref) return;
                btn.disabled = true;
                try {
                  const res = await fetch(\`/api/products?where[ecigReference]=\${encodeURIComponent(ref)}&checkStock=1\`, { credentials: 'include' });
                  const data = await res.json();

                  if (data.stockError) {
                    showProductToast(data.stockError, 'error');
                  } else if (data.products?.length) {
                    const prodName = data.products[0].name || btn.dataset.productName;
                    updateCart(ref, qty);
                    showProductToast(\`"\${prodName}" aggiunto al carrello (\${qty} x)\`, 'success');
                  } else {
                    showProductToast(data.error || 'Errore: prodotto non trovato.', 'error');
                  }
                } catch (e) {
                  showProductToast('Errore di rete. Riprova.', 'error');
                } finally {
                  btn.disabled = false;
                }
              }

              function updateCart(ref, qty) {
                const btn = document.getElementById("prenotaBtn");
                if (!btn) return;
                const cartEl = document.getElementById('cartData');
                if (!cartEl) return;
                try {
                  const cd = JSON.parse(cartEl.textContent);
                  const items = Array.isArray(cd.cart) ? cd.cart : [];

                  // Trova il prodotto per ecigRef (o id).
                  const idx = items.findIndex((p) => p.ecigRef === ref);
                  if (idx >= 0) {
                    items[idx].qty = clampQty(items[idx].qty ?? 1, 1, 10) + qty;
                  } else {
                    items.push({
                      id: btn.dataset.productId,
                      name: btn.dataset.productName || ref,
                      price: Number(btn.dataset.productPrice) || 0,
                      qty: Math.min(qty, 10),
                      img: btn.dataset.productImg || '/assets/frontend/imgs/boxmod.jpg',
                      cat: 'Altro',
                      was: null,
                      ecigRef: ref
                    });
                  }

                  cd.cart = items;
                  cartEl.textContent = JSON.stringify(cd);

                  // Ricarica il carrello senza re-render completo.
                  const countEl = document.getElementById('cartCount');
                  if (countEl) {
                    const totalQty = items.reduce((s, p) => s + (p.qty ?? 1), 0);
                    countEl.textContent = String(totalQty);
                  }
                } catch (_) { /* ignore parse errors */ }
              }

              function clampQty(q, min, max) {
                return Math.max(min, Math.min(max, q));
              }

              function showProductToast(message, type) {
                let area = document.getElementById('productToastArea');
                if (!area) {
                  area = document.createElement('div');
                  area.id = 'productToastArea';
                  area.className = 'fixed top-4 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 pointer-events-none';
                  document.body.appendChild(area);
                }
                const box = document.createElement('div');
                box.className = 'pointer-events-auto rounded-xl px-5 py-3 text-sm font-medium shadow-lg transition-all duration-200 ' +
                  (type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white');
                box.textContent = message;
                area.appendChild(box);
                requestAnimationFrame(() => { box.style.opacity = '1'; });
                setTimeout(() => {
                  box.style.opacity = '0';
                  box.style.transform = 'translateY(-1rem)';
                  setTimeout(() => { box.remove(); }, 200);
                }, 3500);
              }
            })();
          <\/script></div></div></div></section>` })}`;
}, "/Users/kravmac-max/Documents/cms-vape/src/pages/product/[slug].astro", void 0);
var $$file = "/Users/kravmac-max/Documents/cms-vape/src/pages/product/[slug].astro";
var $$url = "/product/[slug]";
// \0virtual:astro:page:src/pages/product/[slug]@_@astro
var page = () => _slug__exports;
export { page };
