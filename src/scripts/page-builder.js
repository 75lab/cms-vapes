// Page Builder — editor grafico vanilla per CMS (pagine + articoli).
// Uso: initPageBuilder({ rootId, hiddenInputName })

const BLOCK_DEFS = [
  { type: "hero",    label: "Hero",    icon: "\u{1F5BC}", fields: [
      { key: "title", label: "Titolo", kind: "text", required: true },
      { key: "subtitle", label: "Sottotitolo", kind: "text" },
      { key: "ctaText", label: "Testo CTA", kind: "text" },
      { key: "ctaUrl", label: "URL CTA", kind: "text", linkPicker: true } ] },
  { type: "text",    label: "Testo",   icon: "\u{1F4C4}", fields: [
      { key: "heading", label: "Intestazione", kind: "text" },
      { key: "body", label: "Corpo", kind: "textarea", required: true } ] },
  { type: "image",   label: "Immagine", icon: "\u{1F3DE}", fields: [
      { key: "src", label: "URL immagine", kind: "text", required: true, upload: true },
      { key: "alt", label: "Testo alternativo", kind: "text" },
      { key: "size", label: "Dimensione", kind: "select", options: [["full","Intera larghezza"],["half","Meta"]] } ] },
  { type: "grid",    label: "Griglia card", icon: "\u25A6", fields: [
      { key: "items", label: "Voci", kind: "repeater", itemLabel: "Voce", nestable: true, fields: [
          { key: "title", label: "Titolo", kind: "text" },
          { key: "description", label: "Descrizione", kind: "textarea" } ] },
      { key: "gridType", label: "Tipo", kind: "select", options: [["card","Card"],["list","Lista"]] } ] },
  { type: "columns", label: "Colonne", icon: "\u25A5", fields: [
      { key: "cols", label: "Numero colonne (2 o 3)", kind: "number" },
      { key: "items", label: "Voci", kind: "repeater", itemLabel: "Voce", nestable: true, fields: [
          { key: "title", label: "Titolo", kind: "text" },
          { key: "body", label: "Corpo", kind: "textarea" } ] } ] },
  { type: "cta",     label: "Pulsante CTA", icon: "\u{1F518}", fields: [
      { key: "text", label: "Testo", kind: "text", required: true },
      { key: "url", label: "URL", kind: "text", required: true, linkPicker: true },
      { key: "variant", label: "Stile", kind: "select", options: [["primary","Primario"],["secondary","Secondario"]] } ] },
  { type: "divider", label: "Separatore", icon: "\u2014", fields: [] },
  { type: "products", label: "Prodotti", icon: "\u{1F6CD}", fields: [
      { key: "title", label: "Intestazione (opzionale)", kind: "text" },
      { key: "productIds", label: "Prodotti", kind: "productPicker" },
      { key: "layout", label: "Visualizzazione", kind: "select", options: [["grid","Righe e colonne"],["carousel","Carosello"]] },
      { key: "cols", label: "Colonne (2-4) — carosello: prodotti per schermata", kind: "number" },
      { key: "colsMobile", label: "Colonne su mobile (< 640px, 1-4) — carosello: prodotti per schermata", kind: "number" } ] },
  { type: "categories", label: "Card categorie", icon: "\u{1F3F7}", fields: [
      { key: "cards", label: "Card", kind: "repeater", itemLabel: "Card", fields: [
          { key: "image", label: "Immagine di sfondo", kind: "text", upload: true },
          { key: "link", label: "Link", kind: "text", linkPicker: true },
          { key: "title", label: "Titolo", kind: "text", required: true },
          { key: "description", label: "Descrizione", kind: "text" } ] } ] },
  { type: "stores",  label: "Punti di Vendita", icon: "\u{1F4CD}", fields: [
      { key: "eyebrow", label: "Etichetta intestazione (opzionale)", kind: "text" },
      { key: "title", label: "Titolo intestazione", kind: "text" },
      { key: "description", label: "Descrizione intestazione", kind: "textarea" },
      { key: "cards", label: "Card", kind: "repeater", itemLabel: "Card", fields: [
          { key: "storeId", label: "Negozio", kind: "storeSelect", required: true },
          { key: "image", label: "Immagine", kind: "text", upload: true } ] },
      { key: "mapUrl", label: "URL mappa — CTA finale (opzionale)", kind: "text", linkPicker: true } ] },
  { type: "slider",  label: "Slider",    icon: "\u{1F3A0}", fields: [
      { key: "slides", label: "Slide", kind: "repeater", itemLabel: "Slide", fields: [
          { key: "badge", label: "Badge (etichetta)", kind: "text" },
          { key: "title", label: "Titolo", kind: "text", required: true },
          { key: "subtitle", label: "Sottotitolo", kind: "textarea" },
          { key: "image", label: "Immagine di sfondo", kind: "text", upload: true },
          { key: "ctaText", label: "CTA — testo", kind: "text" },
          { key: "ctaUrl", label: "CTA — URL", kind: "text", linkPicker: true },
          { key: "cta2Text", label: "CTA secondaria — testo", kind: "text" },
          { key: "cta2Url", label: "CTA secondaria — URL", kind: "text", linkPicker: true } ] },
      { key: "interval", label: "Autoplay (ms)", kind: "number" } ] },
];

// Annidamento: max 3 livelli (blocco principale = livello 1). Lo slider non si annida.
const MAX_NEST = 3;

function defaultPropsFor(type) {
  const def = BLOCK_DEFS.find(d => d.type === type);
  const props = {};
  (def?.fields ?? []).forEach(f => { if (f.kind === "repeater") props[f.key] = []; else if (f.required) props[f.key] = ""; });
  return props;
}

// --- Editor WYSIWYG dei campi textarea ------------------------------------

const WYS_BTNS = [
  ["bold", "<b>B</b>", "Grassetto"],
  ["italic", "<i>I</i>", "Corsivo"],
  ["underline", "<u>U</u>", "Sottolineato"],
  ["strikeThrough", "<s>S</s>", "Barrato"],
  ["createLink", "\u{1F517}", "Inserisci link"],
  ["unlink", "⛓", "Rimuovi link"],
  ["insertUnorderedList", "•", "Elenco puntato"],
  ["insertOrderedList", "1.", "Elenco numerato"],
  ["removeFormat", "⌫", "Rimuovi formattazione"],
];
const WYS_BAR_HTML = WYS_BTNS.map(([cmd, label, title]) => `<button type="button" data-wys-cmd="${cmd}" title="${title}">${label}</button>`).join("");

// Allowlist in uscita: i tag non ammessi diventano testo, tutti gli attributi
// spariscono tranne href su <a> (e solo se non è javascript:).
const WYS_ALLOWED = new Set(["B","STRONG","I","EM","U","S","STRIKE","DEL","A","UL","OL","LI","P","BR","DIV","SPAN"]);
function cleanWysHtml(html) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  tpl.content.querySelectorAll("*").forEach((el) => {
    if (!WYS_ALLOWED.has(el.tagName)) {
      while (el.firstChild) el.parentNode.insertBefore(el.firstChild, el); // mantiene il testo
      el.remove();
      return;
    }
    [...el.attributes].forEach((a) => {
      const keep = el.tagName === "A" && a.name === "href" && !/^\s*javascript:/i.test(a.value);
      if (!keep) el.removeAttribute(a.name);
    });
  });
  return tpl.innerHTML;
}

// Inizializza i widget WYSIWYG presenti in scope (idempotente: i repeater
// ri-renderizzano le righe e richiama questa funzione dopo ogni rebuild).
function bindWysiwygs(scope) {
  scope.querySelectorAll("[data-wys]").forEach((wrap) => {
    if (wrap.dataset.wysBound) return;
    wrap.dataset.wysBound = "1";
    const edit = wrap.querySelector("[data-wys-edit]");
    const hidden = wrap.querySelector("[data-wys-value]");
    if (!edit || !hidden) return;
    const sync = () => { hidden.value = cleanWysHtml(edit.innerHTML); };
    edit.innerHTML = hidden.value; // HTML salvato dall'editor, oppure testo legacy
    edit.addEventListener("input", sync);
    edit.addEventListener("blur", sync);
    // Incolla solo testo semplice: niente HTML esterni.
    edit.addEventListener("paste", (e) => {
      e.preventDefault();
      document.execCommand("insertText", false, e.clipboardData?.getData("text/plain") ?? "");
    });
    wrap.querySelectorAll("[data-wys-cmd]").forEach((btn) => {
      // mousedown preventDefault: la selezione nella zona editabile non si perde.
      btn.addEventListener("mousedown", (e) => e.preventDefault());
      btn.onclick = () => {
        edit.focus();
        const cmd = btn.dataset.wysCmd;
        if (cmd === "createLink") {
          const sel = window.getSelection();
          if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return; // niente testo selezionato
          const url = prompt("URL del link:", "https://");
          if (!url || url === "https://") return;
          document.execCommand("createLink", false, url);
        } else {
          document.execCommand(cmd, false, null);
        }
        sync();
      };
    });
  });
}

// --- Anteprima canvas: riconosce e ripulisce l'HTML "rich" ----------------
// Riconosce solo veri tag HTML (non "<3", "a < b", "<http://x>").
const RICH_RE = /<[a-z!/][a-z0-9]*(?:\s[^>]*)?\/?>/i;
const isRichHtml = (s) => typeof s === "string" && RICH_RE.test(s);
// Doppia sicurezza sul canvas: il valore salvato passa già dall'allowlist, ma
// contenuto legacy dal DB qui viene ripulito dai pattern pericolosi.
function richCanvasHtml(s) {
  return String(s)
    .replace(/<\s*(script|style|iframe|object|embed|form)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*\/?\s*(script|style|iframe|object|embed|form)[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, ' $1="#"');
}

function previewHtml(block) {
  const p = block.props ?? {};
  const esc = (s) => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  // Anteprima ricorsiva dei blocchi annidati: stesso markup del blocco principale.
  const nestedHtml = (blocks) => {
    if (!Array.isArray(blocks) || !blocks.length) return "";
    return `<div class="pb-nested-preview">${blocks.map(b => previewHtml(b)).join("")}</div>`;
  };
  switch (block.type) {
    case "hero": return `<div class="pb-hero"><h1>${esc(p.title)}</h1>${p.subtitle ? `<p>${esc(p.subtitle)}</p>` : ""}${p.ctaText ? `<span class="pb-cta">${esc(p.ctaText)}</span>` : ""}</div>`;
    case "text": return `<div class="pb-text">${p.heading ? `<h2>${esc(p.heading)}</h2>` : ""}${isRichHtml(p.body) ? `<div class="pb-rich">${richCanvasHtml(p.body)}</div>` : `<p>${esc(p.body)}</p>`}</div>`;
    case "image": return `<img src="${esc(p.src)}" alt="${esc(p.alt ?? "")}" style="max-width:${p.size === "half" ? "50%" : "100%"};border-radius:12px;" />`;
    case "grid": { const items = Array.isArray(p.items) ? p.items : []; return `<ul class="pb-grid">${items.map(i => `<li><strong>${esc(i.title)}</strong><br>${isRichHtml(i.description) ? richCanvasHtml(i.description) : esc(i.description ?? "")}${nestedHtml(i.blocks)}</li>`).join("")}</ul>`; }
    case "columns": { const items = Array.isArray(p.items) ? p.items : []; return `<div class="pb-cols" style="grid-template-columns:repeat(${Number(p.cols)||2},1fr)">${items.map(i => `<div><strong>${esc(i.title ?? "")}</strong>${isRichHtml(i.body) ? `<div class="pb-rich">${richCanvasHtml(i.body)}${nestedHtml(i.blocks)}</div>` : `<p>${esc(i.body ?? "")}${nestedHtml(i.blocks)}</p>`}</div>`).join("")}</div>`; }
    case "cta": return `<span class="pb-cta ${p.variant === "secondary" ? "pb-cta-secondary" : ""}">${esc(p.text)}</span>`;
    case "divider": return `<hr style="border:0;border-top:1px solid rgba(255,255,255,.15);margin:16px 0;" />`;
    case "products": {
      const ids = Array.isArray(p.productIds) ? p.productIds : [];
      const nCols = Number(p.cols) || 3, nMob = Number(p.colsMobile) || 2;
      const label = p.layout === "carousel"
        ? `Carosello ${nCols} per schermata · mobile ${nMob}`
        : `Griglia ${nCols} col · mobile ${nMob}`;
      const chips = (window.__PB_PRODUCTS || []).filter(x => ids.includes(x.id)).map(x => `<span style="background:#18181b;border:1px solid rgba(255,255,255,.15);border-radius:999px;padding:2px 10px;font-size:.65rem;">${esc(x.name)}</span>`).join(" ");
      return `<div class="pb-products-preview"><strong>\u{1F6CD} ${ids.length} prodott${ids.length === 1 ? "o" : "i"}</strong> <span style="color:#71717a;font-size:.7rem;">${esc(label)}</span><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;">${chips || '<span style="color:#71717a;font-size:.7rem;">Nessun prodotto selezionato</span>'}</div></div>`;
    }
    case "categories": {
      const items = Array.isArray(p.cards) ? p.cards : [];
      if (!items.length) return `<div class="pb-slider-preview">Nessuna card configurata</div>`;
      return `<div class="pb-slider-preview"><strong>\u{1F3F7} ${items.length} card</strong><ul>${items.map(c => `<li>${esc(c.title ?? "(senza titolo)")}${c.image ? ` <span style="color:#71717a">\u2014 img</span>` : ""}</li>`).join("")}</ul></div>`;
    }
    case "stores": {
      const items = Array.isArray(p.cards) ? p.cards : [];
      if (!items.length) return `<div class="pb-slider-preview">Nessuna card configurata</div>`;
      const storeName = (id) => { const s = (window.__PB_STORES || []).find(x => String(x.id) === String(id)); return s ? s.name : "Negozio #" + (id ?? "?"); };
      return `<div class="pb-slider-preview"><strong>\u{1F4CD} ${items.length} card</strong><ul>${items.map(c => `<li>${esc(storeName(c.storeId))}${c.image ? ` <span style="color:#71717a">\u2014 img</span>` : ""}</li>`).join("")}</ul></div>`;
    }
    case "slider": {
      const items = Array.isArray(p.slides) ? p.slides : [];
      if (!items.length) return `<div class="pb-slider-preview">Nessuna slide configurata</div>`;
      return `<div class="pb-slider-preview"><strong>\u{1F3A0} ${items.length} slide</strong><ul>${items.map(s => `<li>${esc(s.title ?? "(senza titolo)")}${s.image ? ` <span style="color:#71717a">\u2014 img</span>` : ""}</li>`).join("")}</ul></div>`;
    }
    default: return "";
  }
}

export function initPageBuilder(opts) {
  const root = document.getElementById(opts.rootId);
  if (!root) return;
  const hiddenInputName = opts.hiddenInputName ?? "content";
  let blocks = [];

  try {
    const raw = root.dataset.content ? JSON.parse(root.dataset.content) : "[]";
    if (Array.isArray(raw)) blocks = raw;
  } catch {}

  function persist() {
    let el = document.querySelector(`input[name="${hiddenInputName}"]`);
    if (!el) {
      el = document.createElement("input");
      el.type = "hidden"; el.name = hiddenInputName;
      root.closest("form")?.appendChild(el);
    }
    el.value = JSON.stringify(blocks);
  }

  function render() {
    const canvas = root.querySelector(".pb-canvas");
    if (!canvas) return;
    canvas.innerHTML = "";
    blocks.forEach((b, idx) => {
      const def = BLOCK_DEFS.find(d => d.type === b.type);
      const card = document.createElement("div");
      card.className = "pb-card";
      card.dataset.idx = String(idx);
      card.innerHTML = `
        <div class="pb-toolbar" draggable="true">
          <span class="pb-label">${def ? def.icon + " " + def.label : b.type}</span>
          <span class="pb-drag-handle" title="Trascina per spostare">\u2261</span>
          <button type="button" data-act="up" title="Sposta giu">\u2191</button>
          <button type="button" data-act="down" title="Sposta giu">\u2193</button>
          <button type="button" data-act="edit" title="Modifica">\u2699</button>
          <button type="button" data-act="del" title="Elimina">\u2715</button>
        </div>
        <div class="pb-preview">${previewHtml(b)}</div>`;
      card.querySelector('[data-act="up"]').onclick = () => { if (idx > 0) { [blocks[idx-1], blocks[idx]] = [blocks[idx], blocks[idx-1]]; render(); persist(); } };
      card.querySelector('[data-act="down"]').onclick = () => { if (idx < blocks.length - 1) { [blocks[idx+1], blocks[idx]] = [blocks[idx], blocks[idx+1]]; render(); persist(); } };
      card.querySelector('[data-act="del"]').onclick = () => { blocks.splice(idx, 1); render(); persist(); };
      card.querySelector('[data-act="edit"]').onclick = () => openPropsEditor(b, idx);
      bindCardDrag(card);
      canvas.appendChild(card);
    });
    if (!blocks.length) canvas.innerHTML = '<p class="pb-empty">Nessun blocco. Aggiungine uno dalla palette.</p>';
  }

  // Drag & drop dei blocchi: si trascina dalla barra del titolo (drag handle),
  // le frecce ↑↓ restano come metodo alternativo.
  function bindCardDrag(card) {
    const handle = card.querySelector(".pb-toolbar");
    let dragIdx = null;
    handle.addEventListener("dragstart", (e) => {
      dragIdx = Number(card.dataset.idx);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(dragIdx));
      card.classList.add("pb-dragging");
    });
    handle.addEventListener("dragend", () => {
      dragIdx = null;
      card.classList.remove("pb-dragging");
      root.querySelectorAll(".pb-card.pb-drop-before, .pb-card.pb-drop-after").forEach((c) => c.classList.remove("pb-drop-before", "pb-drop-after"));
    });
    // Dragover/drop sull'intera card (non solo la barra): il puntatore viene
    // accettato anche nel gap tra due blocchi o sulla parte bassa di una card.
    const placeIndicator = (e) => {
      const r = card.getBoundingClientRect();
      const before = e.clientY < r.top + r.height / 2;
      card.classList.toggle("pb-drop-before", before);
      card.classList.toggle("pb-drop-after", !before);
    };
    card.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      placeIndicator(e);
    });
    card.addEventListener("dragleave", (e) => {
      // L'indicatore si pulisce solo quando il puntatore lascia davvero la card.
      if (card.contains(e.relatedTarget)) return;
      card.classList.remove("pb-drop-before", "pb-drop-after");
    });
    card.addEventListener("drop", (e) => {
      e.preventDefault();
      const from = Number(e.dataTransfer.getData("text/plain"));
      const to = Number(card.dataset.idx);
      if (!Number.isInteger(from) || from === to) return;
      const r = card.getBoundingClientRect();
      const before = e.clientY < r.top + r.height / 2;
      // Rimuovo prima il blocco trascinatore: l'indice di destinazione si adegga.
      const [moved] = blocks.splice(from, 1);
      let insertAt = from < to ? to - (before ? 1 : 0) : to + (before ? 0 : 1);
      blocks.splice(Math.max(0, Math.min(insertAt, blocks.length)), 0, moved);
      render(); persist();
    });
  }

  function addBlock(type) {
    blocks.push({ type, props: defaultPropsFor(type) });
    render(); persist();
  }

  // --- Helpers repeater -------------------------------------------------
  const escAttr = (s) => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");

  function fieldHtml(f, val, namePrefix) {
    const name = namePrefix ? `${namePrefix}.${f.key}` : f.key;
    if (f.kind === "productPicker") {
      const ids = Array.isArray(val) ? val : [];
      return `<label>${f.label}<span class="pb-picker-btn" data-picker-key="${escAttr(name)}" role="button" tabindex="0">\u{1F6CD} Seleziona prodotti… <em>(${ids.length} scelti)</em></span>
        <input type="hidden" name="${escAttr(name)}" value="${escAttr(JSON.stringify(ids))}" data-picker-ids="1" /></label>`;
    }
    if (f.kind === "storeSelect") {
      const stores = window.__PB_STORES || [];
      const opts = stores.map(s => `<option value="${escAttr(s.id)}" ${String(val)===String(s.id)?"selected":""}>${escAttr(s.city ? `${s.name} — ${s.city}` : s.name)}</option>`).join("");
      return `<label>${f.label}<select name="${escAttr(name)}"><option value="">— seleziona —</option>${opts}</select></label>`;
    }
    if (f.kind === "select") return `<label>${f.label}<select name="${escAttr(name)}">${f.options.map(([ov, ol]) => `<option value="${escAttr(ov)}" ${String(val)===ov?"selected":""}>${ol}</option>`).join("")}</select></label>`;
    if (f.kind === "textarea") return `<label>${f.label}<span class="pb-wys" data-wys><span class="pb-wys-bar">${WYS_BAR_HTML}</span><span class="pb-wys-edit" contenteditable="true" data-wys-edit data-placeholder="Scrivi qui…"></span><input type="hidden" name="${escAttr(name)}" value="${escAttr(val)}" data-wys-value /></span></label>`;
    if (f.linkPicker) {
      // Campo URL con selettore contenuti: l'input resta libero (link esterni),
      // il bottone apre il modale con i contenuti del sito per tipologia.
      return `<label>${f.label} <button type="button" class="pb-link-pick" data-link-picker="${escAttr(name)}" title="Scegli un contenuto del sito">Scegli…</button><input type="text" name="${escAttr(name)}" value="${escAttr(val)}" /></label>`;
    }
    const extra = f.upload
      ? ` <button type="button" class="pb-upload" data-target="${escAttr(name)}">Carica</button> <button type="button" class="pb-link-pick" data-media-picker="${escAttr(name)}" title="Scegli fra le immagini già caricate">Scegli…</button>`
      : "";
    return `<label>${f.label}${extra}<input type="${f.kind === "number" ? "number" : "text"}" name="${escAttr(name)}" value="${escAttr(val)}" /></label>`;
  }

  // Carica la lista dei negozi (id + nome + città) per i selettori storeSelect.
  // Cache one-shot: al primo caricamento ri-renderizza la canvas così le
  // option dei select esistono già alla prima interazione.
  async function loadStores() {
    if (window.__PB_STORES) return window.__PB_STORES;
    try {
      const res = await fetch("/api/stores");
      const data = await res.json();
      window.__PB_STORES = data.stores ?? [];
    } catch {
      window.__PB_STORES = [];
    }
    return window.__PB_STORES;
  }
  loadStores().then(() => render());

  // Carica i prodotti del sito (id + nome) per il picker — usa la ricerca admin esistente.
  async function loadCatalogProducts(q) {
    try {
      const res = await fetch(`/api/search-products?q=${encodeURIComponent(q || "")}&page=1&limit=50`);
      const data = await res.json();
      return (data.products ?? []).map(p => ({ id: p.id, name: p.name }));
    } catch { return []; }
  }

  // Apre un selettore multipla dei prodotti da catalogo.
  // I selezionati vivono in una sezione in cima con ordinamento manuale
  // (frecce ↑↓ o trascinamento); l'array `selected` DEFINISCE l'ordine finale.
  function bindProductPickers(overlay) {
    overlay.querySelectorAll("[data-picker-key]").forEach(btn => {
      btn.onclick = async () => {
        const hidden = overlay.querySelector(`[name="${CSS.escape(btn.dataset.pickerKey)}"][data-picker-ids]`);
        if (!hidden) return;
        let selected = [];
        try { selected = JSON.parse(hidden.value || "[]"); } catch {}
        // Elenco noto dei selezionati (per etichette anteprima) anche se non nel catalogo caricato.
        const known = new Map((window.__PB_PRODUCTS || []).map(x => [x.id, x.name]));
        selected.forEach(id => { if (!known.has(id)) known.set(id, null); });
        const all = await loadCatalogProducts("");
        if (!all.length) { alert("Nessun prodotto disponibile"); return; }
        all.forEach(p => known.set(p.id, p.name));
        window.__PB_PRODUCTS = Array.from(known, ([id, name]) => ({ id, name: name || "Prodotto #" + id }));
        const nameOf = (id) => known.get(id) || "Prodotto #" + id;
        const pick = document.createElement("div");
        pick.className = "pb-overlay";
        pick.innerHTML = `<div class="pb-panel pb-panel-wide">
          <h3>Seleziona prodotti</h3>
          <div class="pb-picker-sel">
            <span class="pb-rep-label">Ordinati (${selected.length}) — trascina o usa le frecce</span>
            <div class="pb-picker-sel-list"></div>
          </div>
          <input type="search" placeholder="Cerca prodotto…" class="pb-picker-search" />
          <div class="pb-picker-list"></div>
          <div class="pb-actions"><button type="button" class="pb-picker-ok">OK (${selected.length})</button><button type="button" class="pb-cancel">Annulla</button></div>
        </div>`;
        document.body.appendChild(pick);
        const selEl = pick.querySelector(".pb-picker-sel-list");
        const listEl = pick.querySelector(".pb-picker-list");
        const okBtn = pick.querySelector(".pb-picker-ok");
        // Trascinamento dei selezionati: si tiene premuto sulla riga.
        let dragId = null;
        let lastFound = all; // lista catalogo attualmente mostrata (per non perderla ai ri-ordini)
        function moveSel(id, dir) {
          const i = selected.indexOf(id);
          const j = i + dir;
          if (i < 0 || j < 0 || j >= selected.length) return;
          [selected[i], selected[j]] = [selected[j], selected[i]];
          renderSel(); renderList(pick.querySelector(".pb-picker-search").value.trim() ? lastFound : all);
        }
        function dropSel(fromId, toId, before) {
          const fi = selected.indexOf(fromId), ti = selected.indexOf(toId);
          if (fi < 0 || ti < 0 || fi === ti) return;
          const [moved] = selected.splice(fi, 1);
          // Dopo il pop, la posizione reale del target si sposta di -1 se era dopo il sorgente.
          const eff = ti > fi ? ti - 1 : ti;
          const at = before ? eff : eff + 1;
          selected.splice(Math.max(0, Math.min(at, selected.length)), 0, moved);
          renderSel(); renderList(pick.querySelector(".pb-picker-search").value.trim() ? lastFound : all);
        }
        function renderSel() {
          selEl.innerHTML = "";
          okBtn.textContent = `OK (${selected.length})`;
          if (!selected.length) { selEl.innerHTML = '<p class="pb-rep-empty">Nessun prodotto selezionato.</p>'; return; }
          selected.forEach((id, i) => {
            const row = document.createElement("div");
            row.className = "pb-picker-row pb-picker-sel-row";
            row.draggable = true;
            row.innerHTML = `<span class="pb-picker-num">${i + 1}</span><span class="pb-picker-name">${escAttr(nameOf(id))}</span>
              <button type="button" class="pb-rep-btn" data-dir="-1" title="Sposta su" ${i === 0 ? "disabled" : ""}>\u2191</button>
              <button type="button" class="pb-rep-btn" data-dir="1" title="Sposta giu" ${i === selected.length - 1 ? "disabled" : ""}>\u2193</button>
              <button type="button" class="pb-rep-btn pb-rep-del" title="Rimuovi">\u2715</button>`;
            row.querySelectorAll("[data-dir]").forEach(b => { b.onclick = (e) => { e.stopPropagation(); moveSel(id, Number(b.dataset.dir)); }; });
            row.querySelector(".pb-rep-del").onclick = (e) => {
              e.stopPropagation();
              selected = selected.filter(x => x !== id);
              renderSel(); renderList(pick.querySelector(".pb-picker-search").value.trim() ? lastFound : all);
            };
            row.addEventListener("dragstart", (e) => { dragId = id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(id)); row.classList.add("pb-dragging"); });
            row.addEventListener("dragend", () => { dragId = null; row.classList.remove("pb-dragging"); selEl.querySelectorAll(".pb-drop-before,.pb-drop-after").forEach(r => r.classList.remove("pb-drop-before","pb-drop-after")); });
            row.addEventListener("dragover", (e) => {
              if (dragId === null || dragId === id) return;
              e.preventDefault(); e.dataTransfer.dropEffect = "move";
              const r = row.getBoundingClientRect();
              const before = e.clientY < r.top + r.height / 2;
              row.classList.toggle("pb-drop-before", before);
              row.classList.toggle("pb-drop-after", !before);
            });
            row.addEventListener("dragleave", (e) => { if (row.contains(e.relatedTarget)) return; row.classList.remove("pb-drop-before","pb-drop-after"); });
            row.addEventListener("drop", (e) => { if (dragId === null) return; e.preventDefault(); dropSel(dragId, id, e.clientY < row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2); });
            selEl.appendChild(row);
          });
        }
        function renderList(items) {
          lastFound = items;
          listEl.innerHTML = "";
          items.forEach(p => {
            const row = document.createElement("label");
            row.className = "pb-picker-row";
            row.innerHTML = `<input type="checkbox" value="${p.id}" ${selected.includes(p.id) ? "checked" : ""} /> <span>${escAttr(p.name)}</span>`;
            row.querySelector("input").onchange = (e) => {
              const id = Number(e.target.value);
              if (e.target.checked) { if (!selected.includes(id)) selected.push(id); }
              else selected = selected.filter(x => x !== id);
              okBtn.textContent = `OK (${selected.length})`;
              renderSel();
            };
            listEl.appendChild(row);
          });
        }
        renderSel();
        renderList(all);
        let searchTimer;
        pick.querySelector(".pb-picker-search").oninput = (e) => {
          const term = e.target.value.trim();
          clearTimeout(searchTimer);
          if (!term) { renderList(all); return; }
          searchTimer = setTimeout(async () => {
            const found = await loadCatalogProducts(term);
            found.forEach(p => known.set(p.id, p.name));
            renderList(found);
          }, 250);
        };
        pick.querySelector(".pb-cancel").onclick = () => pick.remove();
        okBtn.onclick = () => {
          hidden.value = JSON.stringify(selected);
          btn.innerHTML = `\u{1F6CD} Seleziona prodotti… <em>(${selected.length} scelti)</em>`;
          pick.remove();
        };
      };
    });
  }

  // --- Selettore contenuti per i campi URL (linkPicker) --------------------
  // Carica una sola volta (cache per pagina) i contenuti del sito raggruppati
  // per tipologia da /api/content-links.
  async function loadLinkGroups() {
    if (window.__PB_LINKS) return window.__PB_LINKS;
    try {
      const res = await fetch("/api/content-links");
      const data = await res.json();
      window.__PB_LINKS = Array.isArray(data.groups) ? data.groups : [];
    } catch {
      window.__PB_LINKS = [];
    }
    return window.__PB_LINKS;
  }

  // Il modale elenca i contenuti per tipologia con filtro; la scelta compila
  // l'input target, che resta editabile per digitare un link esterno.
  function bindLinkPickers(overlay) {
    overlay.querySelectorAll("[data-link-picker]").forEach((btn) => {
      btn.onclick = async () => {
        const input = overlay.querySelector(`[name="${CSS.escape(btn.dataset.linkPicker)}"]`);
        if (!input) return;
        const groups = await loadLinkGroups();
        if (!groups.length) { alert("Nessun contenuto disponibile"); return; }
        const pick = document.createElement("div");
        pick.className = "pb-overlay";
        // Testata sticky in alto: l'elenco può essere lunghissimo (tutto il
        // catalogo) e il pulsante di chiusura deve restare raggiungibile
        // senza scrollare fino in fondo.
        pick.innerHTML = `<div class="pb-panel pb-panel-wide">
          <div class="pb-modal-head"><h3>Scegli un contenuto</h3><button type="button" class="pb-modal-close" title="Chiudi">✕</button></div>
          <input type="search" placeholder="Filtra per nome o URL…" class="pb-picker-search" />
          <div class="pb-link-list"></div>
        </div>`;
        document.body.appendChild(pick);
        const listEl = pick.querySelector(".pb-link-list");
        const searchEl = pick.querySelector(".pb-picker-search");
        function renderList(term) {
          const q = term.trim().toLowerCase();
          listEl.innerHTML = "";
          let shown = 0;
          groups.forEach((g) => {
            const items = g.items.filter((it) => !q || it.label.toLowerCase().includes(q) || it.url.toLowerCase().includes(q));
            if (!items.length) return;
            shown += items.length;
            const groupEl = document.createElement("div");
            groupEl.className = "pb-link-group";
            groupEl.innerHTML = `<span class="pb-link-group-title">${escAttr(g.label)}</span>`;
            items.forEach((it) => {
              const row = document.createElement("button");
              row.type = "button";
              row.className = "pb-link-item";
              row.textContent = it.label;
              row.title = it.url;
              row.onclick = () => { input.value = it.url; pick.remove(); };
              groupEl.appendChild(row);
            });
            listEl.appendChild(groupEl);
          });
          if (!shown) listEl.innerHTML = '<p class="pb-rep-empty">Nessun risultato.</p>';
        }
        renderList("");
        searchEl.oninput = () => renderList(searchEl.value);
        pick.querySelector(".pb-modal-close").onclick = () => pick.remove();
        searchEl.focus();
      };
    });
  }

  // --- Libreria media per i campi immagine (upload: true) -------------------
  // "Scegli…" apre un modale con i file già caricati (DATA_DIR/uploads): il
  // click sulla cella compila l'input, la ✕ elimina il file se non referenziato
  // (il server rifiuta con 409 se è in uso). Nessuna cache: la libreria cambia
  // a ogni upload.
  function bindMediaPickers(overlay) {
    overlay.querySelectorAll("[data-media-picker]").forEach((btn) => {
      btn.onclick = async () => {
        const input = overlay.querySelector(`[name="${CSS.escape(btn.dataset.mediaPicker)}"]`);
        if (!input) return;
        let media = [];
        try {
          const res = await fetch("/api/media");
          const data = await res.json();
          media = Array.isArray(data.media) ? data.media : [];
        } catch {
          // Lista vuota: il modale mostra lo stato "nessuna immagine".
        }
        const pick = document.createElement("div");
        pick.className = "pb-overlay";
        pick.innerHTML = `<div class="pb-panel pb-panel-wide">
          <h3>Immagini a sistema</h3>
          <input type="search" placeholder="Filtra per nome file…" class="pb-picker-search" />
          <div class="pb-media-grid"></div>
          <div class="pb-actions"><button type="button" class="pb-cancel">Chiudi</button></div>
        </div>`;
        document.body.appendChild(pick);
        const gridEl = pick.querySelector(".pb-media-grid");
        const searchEl = pick.querySelector(".pb-picker-search");
        function renderGrid() {
          const q = (searchEl.value || "").trim().toLowerCase();
          const items = media.filter((m) => !q || m.name.toLowerCase().includes(q));
          gridEl.innerHTML = "";
          if (!items.length) {
            gridEl.innerHTML = `<p class="pb-rep-empty">${media.length ? "Nessuna corrispondenza." : "Nessuna immagine caricata: usa “Carica” per aggiungerne una."}</p>`;
            return;
          }
          items.forEach((m) => {
            const cell = document.createElement("div");
            cell.className = "pb-media-cell";
            cell.innerHTML = `<img src="${escAttr(m.url)}" alt="" loading="lazy" /><span class="pb-media-name" title="${escAttr(m.name)}">${escAttr(m.name)}</span>`;
            const del = document.createElement("button");
            del.type = "button";
            del.className = "pb-media-del";
            del.title = "Elimina immagine";
            del.textContent = "\u2715";
            del.onclick = async (e) => {
              e.stopPropagation();
              if (!confirm(`Eliminare ${m.name}?`)) return;
              try {
                const res = await fetch(`/api/media?name=${encodeURIComponent(m.name)}`, { method: "DELETE" });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) { alert(data.error || "Eliminazione fallita"); return; }
                media = media.filter((x) => x.name !== m.name);
                renderGrid();
              } catch { alert("Errore di eliminazione"); }
            };
            cell.appendChild(del);
            cell.onclick = () => { input.value = m.url; pick.remove(); };
            gridEl.appendChild(cell);
          });
        }
        renderGrid();
        searchEl.oninput = renderGrid;
        pick.querySelector(".pb-cancel").onclick = () => pick.remove();
        searchEl.focus();
      };
    });
  }

  function repeaterHtml(f, list, canNest) {
    const items = Array.isArray(list) ? list : [];
    const rows = items.map((item, i) => `
      <div class="pb-rep-item" data-idx="${i}">
        <div class="pb-rep-head">
          <span class="pb-rep-title">${escAttr(f.itemLabel ?? "Voce")} ${i + 1}</span>
          <button type="button" class="pb-rep-btn" data-act="up" title="Sposta su">\u2191</button>
          <button type="button" class="pb-rep-btn" data-act="down" title="Sposta giu">\u2193</button>
          <button type="button" class="pb-rep-btn pb-rep-del" data-act="del" title="Rimuovi">\u2715</button>
        </div>
        ${f.fields.map(sub => fieldHtml(sub, item?.[sub.key], `rep_${escAttr(f.key)}_${i}`)).join("")}
        ${f.nestable ? nestedSectionHtml(item?.blocks, `rep_${escAttr(f.key)}_${i}`, canNest) : ""}
      </div>`).join("");
    return `<div class="pb-rep" data-rep-key="${escAttr(f.key)}">
      <span class="pb-rep-label">${f.label}</span>
      ${rows || '<p class="pb-rep-empty">Nessuna voce. Aggiungi la prima.</p>'}
      <button type="button" class="pb-rep-add">+ Aggiungi ${escAttr((f.itemLabel ?? "voce").toLowerCase())}</button>
    </div>`;
  }

  // Sezione "Blocchi annidati" dentro una voce del repeater: i dati vivono in un hidden input JSON.
  function nestedSectionHtml(blocks, inputName, canNest) {
    const arr = Array.isArray(blocks) ? blocks : [];
    return `<div class="pb-nested">
      <span class="pb-rep-label">Blocchi annidati</span>
      <input type="hidden" name="${escAttr(inputName)}.blocks" value="${escAttr(JSON.stringify(arr))}" />
      <div class="pb-nested-list"></div>
      ${canNest ? '<button type="button" class="pb-btn-add-block">+ Blocco</button>' : ""}
    </div>`;
  }

  // Rende i chip dei blocchi annidati leggendo gli hidden input correnti.
  function renderNestedChips(overlay, f) {
    overlay.querySelectorAll(`[data-rep-key="${CSS.escape(f.key)}"] .pb-nested`).forEach(sec => {
      const inp = sec.querySelector('input[type="hidden"]');
      let arr = [];
      try { arr = JSON.parse(inp?.value || "[]"); } catch {}
      if (!Array.isArray(arr)) arr = [];
      const listEl = sec.querySelector(".pb-nested-list");
      if (!listEl) return;
      listEl.innerHTML = "";
      if (!arr.length) listEl.innerHTML = '<p class="pb-rep-empty">Nessun blocco annidato.</p>';
      arr.forEach((b, bi) => {
        const def = BLOCK_DEFS.find(d => d.type === b?.type);
        const chip = document.createElement("div");
        chip.className = "pb-chip";
        chip.innerHTML = `<span>${def ? def.icon + " " + escAttr(def.label) : escAttr(String(b?.type ?? "?"))}</span>`;
        
        // Pulsanti per spostare su/giù
        const upBtn = document.createElement("button");
        upBtn.type = "button"; upBtn.className = "pb-rep-btn"; upBtn.title = "Sposta su"; upBtn.textContent = "\u2191";
        upBtn.disabled = bi === 0;
        upBtn.onclick = () => {
          if (bi > 0) { [arr[bi-1], arr[bi]] = [arr[bi], arr[bi-1]]; inp.value = JSON.stringify(arr); renderNestedChips(overlay, f); }
        };
        
        const downBtn = document.createElement("button");
        downBtn.type = "button"; downBtn.className = "pb-rep-btn"; downBtn.title = "Sposta giu"; downBtn.textContent = "\u2193";
        downBtn.disabled = bi === arr.length - 1;
        downBtn.onclick = () => {
          if (bi < arr.length - 1) { [arr[bi+1], arr[bi]] = [arr[bi], arr[bi+1]]; inp.value = JSON.stringify(arr); renderNestedChips(overlay, f); }
        };
        
        const editBtn = document.createElement("button");
        editBtn.type = "button"; editBtn.className = "pb-rep-btn pb-chip-edit"; editBtn.title = "Modifica"; editBtn.textContent = "\u270E";
        editBtn.onclick = () => {
          // Il blocco annidato è un livello sotto il form corrente (max MAX_NEST).
          const depth = Number(overlay.dataset.depth || 1) + 1;
          openBlockForm(b, depth, () => { inp.value = JSON.stringify(arr); renderNestedChips(overlay, f); });
        };
        
        const delBtn = document.createElement("button");
        delBtn.type = "button"; delBtn.className = "pb-rep-btn pb-rep-del"; delBtn.title = "Rimuovi"; delBtn.textContent = "\u2715";
        delBtn.onclick = () => { arr.splice(bi, 1); inp.value = JSON.stringify(arr); renderNestedChips(overlay, f); };
        
        chip.append(upBtn, downBtn, editBtn, delBtn);
        listEl.appendChild(chip);
      });
    });
  }

  // Palette ridotta per i blocchi annidati (lo slider è escluso).
  function openNestedPalette(onPick) {
    const overlay = document.createElement("div");
    overlay.className = "pb-overlay";
    const types = BLOCK_DEFS.filter(d => d.type !== "slider");
    overlay.innerHTML = `<div class="pb-panel">
      <h3>Aggiungi blocco annidato</h3>
      <div class="pb-nested-pal">${types.map(d => `<button type="button" data-type="${escAttr(d.type)}">${d.icon} ${escAttr(d.label)}</button>`).join("")}</div>
      <div class="pb-actions"><button type="button" class="pb-cancel">Annulla</button></div>
    </div>`;
    document.body.appendChild(overlay);
    overlay.querySelectorAll("[data-type]").forEach(btn => {
      btn.onclick = () => { onPick(btn.dataset.type); overlay.remove(); };
    });
    overlay.querySelector(".pb-cancel").onclick = () => overlay.remove();
  }

  // Raccoglie gli item di un repeater dal DOM, inclusi i blocchi annidati.
  function collectRepeater(overlay, f) {
    const wrap = overlay.querySelector(`[data-rep-key="${CSS.escape(f.key)}"]`);
    const list = [];
    if (!wrap) return list;
    wrap.querySelectorAll(".pb-rep-item").forEach(row => {
      const obj = {};
      f.fields.forEach(sub => {
        const inp = row.querySelector(`[name="rep_${f.key}_${row.dataset.idx}.${sub.key}"]`);
        if (inp) obj[sub.key] = inp.value;
      });
      if (f.nestable) {
        const binp = row.querySelector(`[name="rep_${f.key}_${row.dataset.idx}.blocks"]`);
        if (binp) { try { const arr = JSON.parse(binp.value || "[]"); if (Array.isArray(arr) && arr.length) obj.blocks = arr; } catch {} }
      }
      list.push(obj);
    });
    return list;
  }

  function bindRepeater(overlay, f) {
    bindWysiwygs(overlay); // idempotente: copre il ri-render outerHTML delle righe
    bindLinkPickers(overlay); // idem per i campi URL dei repeater (es. slide, card)
    bindMediaPickers(overlay); // idem per i campi immagine dei repeater
    const wrap = overlay.querySelector(`[data-rep-key="${CSS.escape(f.key)}"]`);
    if (!wrap) return;
    // Il livello di annidamento è sull'overlay: canNest vale finché non superiamo MAX_NEST.
    const canNest = Number(overlay.dataset.depth || 1) < MAX_NEST;
    // Blocchi annidati nelle voci (solo repeater "nestable": colonne/griglia).
    if (f.nestable) {
      renderNestedChips(overlay, f);
      wrap.querySelectorAll(".pb-btn-add-block").forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const sec = btn.closest(".pb-nested");
          const inp = sec.querySelector('input[type="hidden"]');
          openNestedPalette((type) => {
            let arr = [];
            try { arr = JSON.parse(inp.value || "[]"); } catch {}
            if (!Array.isArray(arr)) arr = [];
            const newBlock = { type, props: defaultPropsFor(type) };
            // Aggiunge subito il blocco all'array e aggiorna la UI.
            arr.push(newBlock);
            inp.value = JSON.stringify(arr);
            renderNestedChips(overlay, f);
          });
        };
      });
    }
    // Upload immagine: ogni bottone Carica punta al proprio input via data-target.
    wrap.querySelectorAll(".pb-upload").forEach(btn => {
      btn.onclick = () => {
        const inp = overlay.querySelector(`[name="${CSS.escape(btn.dataset.target)}"]`);
        if (!inp) return;
        const picker = document.createElement("input");
        picker.type = "file"; picker.accept = "image/png,image/jpeg,image/webp,image/gif";
        picker.onchange = async () => {
          if (!picker.files?.[0]) return;
          const fd = new FormData(); fd.append("file", picker.files[0]);
          try {
            const res = await fetch("/api/upload", { method: "POST", body: fd });
            const data = await res.json();
            if (data.url) inp.value = data.url; else alert(data.error || "Upload fallito");
          } catch { alert("Errore di upload"); }
        };
        picker.click();
      };
    });
    wrap.querySelector(".pb-rep-add")?.addEventListener("click", () => {
      const empty = f.fields.map(sub => ({ key: sub.key, val: "" }));
      const item = {};
      f.fields.forEach(sub => { item[sub.key] = ""; });
      addItem(item);
    });
    function collect() {
      return collectRepeater(overlay, f);
    }
    function addItem(item) {
      // Riumonta la lista con l'elemento aggiunto in coda.
      const list = collect();
      list.push(item);
      wrap.outerHTML = repeaterHtml(f, list, canNest);
      bindRepeater(overlay, f);
    }
    wrap.addEventListener("click", (e) => {
      const btn = e.target.closest(".pb-rep-btn");
      if (!btn) return;
      const row = btn.closest(".pb-rep-item");
      const list = collect();
      const i = Number(row.dataset.idx);
      if (btn.dataset.act === "del") list.splice(i, 1);
      else if (btn.dataset.act === "up" && i > 0) [list[i-1], list[i]] = [list[i], list[i-1]];
      else if (btn.dataset.act === "down" && i < list.length - 1) [list[i+1], list[i]] = [list[i], list[i+1]];
      else return;
      wrap.outerHTML = repeaterHtml(f, list, canNest);
      bindRepeater(overlay, f);
    });
  }

  // HTML dei campi di un blocco; canNest dipende dal livello (max MAX_NEST).
  function formFieldsHtml(def, props, depth) {
    return def.fields.map(f => {
      const v = props?.[f.key];
      if (f.kind === "repeater") return repeaterHtml(f, v, depth < MAX_NEST);
      return fieldHtml(f, v ?? "", "");
    }).join("");
  }

  // Upload per i campi semplici con upload:true (es. Immagine.src).
  function bindFormUploads(overlay) {
    overlay.querySelectorAll(".pb-upload").forEach(btn => {
      if (btn.closest("[data-rep-key]")) return; // gestito dal repeater
      btn.onclick = () => {
        const inp = overlay.querySelector(`[name="${CSS.escape(btn.dataset.target)}"]`);
        if (!inp) return;
        const picker = document.createElement("input");
        picker.type = "file"; picker.accept = "image/png,image/jpeg,image/webp,image/gif";
        picker.onchange = async () => {
          if (!picker.files?.[0]) return;
          const fd = new FormData(); fd.append("file", picker.files[0]);
          try {
            const res = await fetch("/api/upload", { method: "POST", body: fd });
            const data = await res.json();
            if (data.url) inp.value = data.url; else alert(data.error || "Upload fallito");
          } catch { alert("Errore di upload"); }
        };
        picker.click();
      };
    });
  }

  // Form di modifica di un blocco a qualsiasi livello di annidamento.
  function openBlockForm(block, depth, onDone) {
    const def = BLOCK_DEFS.find(d => d.type === block?.type);
    if (!def) return;
    if (!block.props) block.props = {};
    const hasRep = (def.fields ?? []).some(f => f.kind === "repeater");
    const overlay = document.createElement("div");
    overlay.className = "pb-overlay";
    overlay.dataset.depth = String(depth);
    overlay.innerHTML = `<div class="pb-panel${hasRep ? " pb-panel-wide" : ""}">
      <h3>Modifica: ${def.label}</h3>
      <form id="pbPropsForm">${formFieldsHtml(def, block.props, depth)}
      <div class="pb-actions"><button type="submit">Salva</button><button type="button" class="pb-cancel">Annulla</button></div></form>
    </div>`;
    document.body.appendChild(overlay);

    bindFormUploads(overlay);
    bindWysiwygs(overlay);
    (def.fields ?? []).forEach(f => { if (f.kind === "repeater") bindRepeater(overlay, f); });
    bindProductPickers(overlay);
    bindLinkPickers(overlay);
    bindMediaPickers(overlay);

    overlay.querySelector(".pb-cancel").onclick = () => overlay.remove();
    overlay.querySelector("#pbPropsForm").onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      def.fields.forEach(f => {
        if (f.kind === "repeater") {
          block.props[f.key] = collectRepeater(overlay, f);
        } else if (f.kind === "productPicker") {
          try { block.props[f.key] = JSON.parse(overlay.querySelector(`[name="${CSS.escape(f.key)}"][data-picker-ids]`)?.value || "[]"); } catch { block.props[f.key] = []; }
        } else {
          let v = fd.get(f.key);
          if (f.kind === "number") v = Number(v) || 0;
          block.props[f.key] = v;
        }
      });
      overlay.remove();
      onDone?.();
    };
  }

  function openPropsEditor(block, idx) {
    openBlockForm(block, 1, () => { render(); persist(); });
  }

  // Apre un iframe con l'anteprima della pagina completa renderizzata dagli stessi componenti Astro del frontend.
  function openLivePreview() {
    const json = JSON.stringify(blocks);
    const b64 = btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const overlay = document.createElement("div");
    overlay.className = "pb-overlay";
    overlay.innerHTML = `<div class="pb-panel pb-panel-wide">
      <h3>Anteprima pagina completa</h3>
      <iframe id="pbPreviewFrame" style="width:100%;height:70vh;border:none;border-radius:8px;background:#fff;"></iframe>
      <div class="pb-actions"><button type="button" class="pb-cancel">Chiudi</button></div>
    </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector("#pbPreviewFrame").src = `/preview?c=${b64}`;
    overlay.querySelector(".pb-cancel").onclick = () => overlay.remove();
  }

  const palette = root.querySelector(".pb-palette");
  if (palette) {
    BLOCK_DEFS.forEach(d => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "pb-pal-btn";
      btn.innerHTML = `${d.icon}<span>${d.label}</span>`;
      btn.onclick = () => addBlock(d.type);
      palette.appendChild(btn);
    });
    const prevBtn = document.createElement("button");
    prevBtn.type = "button"; prevBtn.className = "pb-pal-btn pb-preview-all";
    prevBtn.innerHTML = `\u{1F441}<span>Anteprima pagina</span>`;
    prevBtn.onclick = () => openLivePreview();
    palette.appendChild(prevBtn);
  }

  render(); persist();
}
