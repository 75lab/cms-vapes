// Admin product page JS — sync + modali.

const q = (id) => document.getElementById(id);
const SYNC_STORE_ID = 166;

// --- Dati server (letti da data-* attributes, evita <script> close tag → Astro 7.4) ---
const globalsEl = document.getElementById('brandData');

// Popola brand cards (da JSON, generato client-side per evitare Astro 7.4 match close tag).
(function () {
  const c = document.getElementById('brandCardsContainer');
  if (!c || !globalsEl) return;
  const brands = JSON.parse(globalsEl.dataset.brands || '[]');
  const s = String.fromCharCode(47); // per SVG xmlns, evita /literal nel source.
  const html = brands.map((b) => {
    return '<span class="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-[4px] text-xs font-medium text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"><span>' + b.name + '</span><button type="button" data-action="editBrand" data-id="' + b.id + '" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" aria-label="Modifica marca"><svg xmlns="' + s + 'www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button><button type="button" data-action="deleteBrand" data-id="' + b.id + '" class="text-slate-400 hover:text-red-500 dark:hover:text-red-400" aria-label="Elimina marca"><svg xmlns="' + s + 'www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18"/><path d="m6 6 12 12"/></svg></button></span>';
  }).join('\n');
  c.innerHTML = html;

  // Event delegation (singolo listener su container).
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = Number(btn.dataset.id);
    if (action === 'editBrand') { window.editBrand(id); openBrandModal(); }
    else if (action === 'deleteBrand') { deleteBrand(id); }
  });
})();

// --- Modali categorie / marche ---
window.openCategoryModal = () => { const m = q('categoryModal'); if (m) { m.classList.remove("hidden"); m.classList.add("flex"); } };
window.closeCategoryModal = () => { const m = q('categoryModal'); if (m) { m.classList.remove("flex"); m.classList.add("hidden"); } };
window.openBrandModal = () => { const m = q('brandModal'); if (m) { m.classList.remove("hidden"); m.classList.add("flex"); } };
window.closeBrandModal = () => { const m = q('brandModal'); if (m) { m.classList.remove("flex"); m.classList.add("hidden"); } };

// --- Sync cataloghi / giacenze ---
window.syncProducts = async () => { const res = await fetch(`/api/sync-products/${SYNC_STORE_ID}`, { method: 'POST' }); const data = await res.json(); if (data.success) alert(`Cataloghi sincronizzati: ${data.count} prodotti.`); else alert(data.error ?? "Errore sconosciuto"); };
window.syncStock = async () => { const res = await fetch(`/api/sync-stock/${SYNC_STORE_ID}`, { method: 'POST' }); const data = await res.json(); if (data.success) alert(`Giacenze sincronizzate: ${data.count} prodotti.`); else alert(data.error ?? "Errore sconosciuto"); };

// --- Reset form ---
window.resetProductForm = () => { window.location.href = '/admin/products'; };

// --- Edit marca (usato da event delegation + URL load) ---
window.editBrand = (id) => {
  const brands = (globalsEl ? JSON.parse(globalsEl.dataset.brands || '[]') : []);
  const brand = brands.find(b => b.id === id);
  if (!brand) return;
  // Setta i campi del form di marca (l'elemento hidden non è reattivo da JS esterno).
  var hid = document.getElementById('brandEditIdInput');
  if (hid) hid.value = String(brand.id);
  var nameInp = document.getElementById('brandNameInput');
  if (nameInp) nameInp.value = brand.name;
};

// --- Elimina marca (usato da event delegation sulle card) ---
window.deleteBrand = (id) => { const f = document.getElementById('deleteBrandForm'); if (!f) return; f.querySelector('[name="deleteBrandId"]').value = String(id); f.submit(); };

// --- Auto-open modali dalla URL ---
(function () { const s = window.location.search; if (s.indexOf("editCat=") !== -1) openCategoryModal(); })();
(function () { const bEdit = window.location.search.indexOf("brandEdit="); if (bEdit !== -1) { const id = Number(window.location.search.slice(bEdit + 10).split("&")[0]); if (id) { window.editBrand(id); openBrandModal(); } } })();

// --- Auto-open form prodotto dalla URL ---
(function () { const search = window.location.search; if (search.indexOf("edit=") !== -1 && search.indexOf("editCat=") === -1) { const f = q('newProductForm'); if (f) { f.open = true; } } else if (search.indexOf("edit=") !== -1 || search.indexOf("editCat=") !== -1) { resetProductForm(); } })();
