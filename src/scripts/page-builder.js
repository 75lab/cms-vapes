// Page Builder — editor grafico vanilla per CMS (pagine + articoli).
// Uso: initPageBuilder({ rootId, hiddenInputName })

const BLOCK_DEFS = [
  { type: "hero",    label: "Hero",    icon: "\u{1F5BC}", fields: [
      { key: "title", label: "Titolo", kind: "text", required: true },
      { key: "subtitle", label: "Sottotitolo", kind: "text" },
      { key: "ctaText", label: "Testo CTA", kind: "text" },
      { key: "ctaUrl", label: "URL CTA", kind: "text" } ] },
  { type: "text",    label: "Testo",   icon: "\u{1F4C4}", fields: [
      { key: "heading", label: "Intestazione", kind: "text" },
      { key: "body", label: "Corpo", kind: "textarea", required: true } ] },
  { type: "image",   label: "Immagine", icon: "\u{1F3DE}", fields: [
      { key: "src", label: "URL immagine", kind: "text", required: true, upload: true },
      { key: "alt", label: "Testo alternativo", kind: "text" },
      { key: "size", label: "Dimensione", kind: "select", options: [["full","Intera larghezza"],["half","Meta"]] } ] },
  { type: "grid",    label: "Griglia card", icon: "\u25A6", fields: [
      { key: "items", label: "Voci", kind: "repeater", itemLabel: "Voce", fields: [
          { key: "title", label: "Titolo", kind: "text" },
          { key: "description", label: "Descrizione", kind: "textarea" } ] },
      { key: "gridType", label: "Tipo", kind: "select", options: [["card","Card"],["list","Lista"]] } ] },
  { type: "columns", label: "Colonne", icon: "\u25A5", fields: [
      { key: "cols", label: "Numero colonne (2 o 3)", kind: "number" },
      { key: "items", label: "Voci", kind: "repeater", itemLabel: "Voce", fields: [
          { key: "title", label: "Titolo", kind: "text" },
          { key: "body", label: "Corpo", kind: "textarea" } ] } ] },
  { type: "cta",     label: "Pulsante CTA", icon: "\u{1F518}", fields: [
      { key: "text", label: "Testo", kind: "text", required: true },
      { key: "url", label: "URL", kind: "text", required: true },
      { key: "variant", label: "Stile", kind: "select", options: [["primary","Primario"],["secondary","Secondario"]] } ] },
  { type: "divider", label: "Separatore", icon: "\u2014", fields: [] },
  { type: "slider",  label: "Slider",    icon: "\u{1F3A0}", fields: [
      { key: "slides", label: "Slide", kind: "repeater", itemLabel: "Slide", fields: [
          { key: "badge", label: "Badge (etichetta)", kind: "text" },
          { key: "title", label: "Titolo", kind: "text", required: true },
          { key: "subtitle", label: "Sottotitolo", kind: "textarea" },
          { key: "image", label: "Immagine di sfondo", kind: "text", upload: true },
          { key: "ctaText", label: "CTA — testo", kind: "text" },
          { key: "ctaUrl", label: "CTA — URL", kind: "text" },
          { key: "cta2Text", label: "CTA secondaria — testo", kind: "text" },
          { key: "cta2Url", label: "CTA secondaria — URL", kind: "text" } ] },
      { key: "interval", label: "Autoplay (ms)", kind: "number" } ] },
];

function previewHtml(block) {
  const p = block.props ?? {};
  const esc = (s) => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  switch (block.type) {
    case "hero": return `<div class="pb-hero"><h1>${esc(p.title)}</h1>${p.subtitle ? `<p>${esc(p.subtitle)}</p>` : ""}${p.ctaText ? `<span class="pb-cta">${esc(p.ctaText)}</span>` : ""}</div>`;
    case "text": return `<div class="pb-text">${p.heading ? `<h2>${esc(p.heading)}</h2>` : ""}<p>${esc(p.body)}</p></div>`;
    case "image": return `<img src="${esc(p.src)}" alt="${esc(p.alt ?? "")}" style="max-width:${p.size === "half" ? "50%" : "100%"};border-radius:12px;" />`;
    case "grid": { const items = Array.isArray(p.items) ? p.items : []; return `<ul class="pb-grid">${items.map(i => `<li><strong>${esc(i.title)}</strong><br>${esc(i.description ?? "")}</li>`).join("")}</ul>`; }
    case "columns": { const items = Array.isArray(p.items) ? p.items : []; return `<div class="pb-cols" style="grid-template-columns:repeat(${Number(p.cols)||2},1fr)">${items.map(i => `<div><strong>${esc(i.title ?? "")}</strong><p>${esc(i.body ?? "")}</p></div>`).join("")}</div>`; }
    case "cta": return `<span class="pb-cta ${p.variant === "secondary" ? "pb-cta-secondary" : ""}">${esc(p.text)}</span>`;
    case "divider": return `<hr style="border:0;border-top:1px solid rgba(255,255,255,.15);margin:16px 0;" />`;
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
      card.innerHTML = `
        <div class="pb-toolbar">
          <span class="pb-label">${def ? def.icon + " " + def.label : b.type}</span>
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
      canvas.appendChild(card);
    });
    if (!blocks.length) canvas.innerHTML = '<p class="pb-empty">Nessun blocco. Aggiungine uno dalla palette.</p>';
  }

  function addBlock(type) {
    const def = BLOCK_DEFS.find(d => d.type === type);
    const props = {};
    (def?.fields ?? []).forEach(f => { if (f.kind === "repeater") props[f.key] = []; else if (f.required) props[f.key] = ""; });
    blocks.push({ type, props });
    render(); persist();
  }

  // --- Helpers repeater -------------------------------------------------
  const escAttr = (s) => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");

  function fieldHtml(f, val, namePrefix) {
    const name = namePrefix ? `${namePrefix}.${f.key}` : f.key;
    if (f.kind === "select") return `<label>${f.label}<select name="${escAttr(name)}">${f.options.map(([ov, ol]) => `<option value="${escAttr(ov)}" ${String(val)===ov?"selected":""}>${ol}</option>`).join("")}</select></label>`;
    if (f.kind === "textarea") return `<label>${f.label}<textarea name="${escAttr(name)}" rows="3">${escAttr(val)}</textarea></label>`;
    const extra = f.upload ? ` <button type="button" class="pb-upload" data-target="${escAttr(name)}">Carica</button>` : "";
    return `<label>${f.label}${extra}<input type="${f.kind === "number" ? "number" : "text"}" name="${escAttr(name)}" value="${escAttr(val)}" /></label>`;
  }

  function repeaterHtml(f, list) {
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
      </div>`).join("");
    return `<div class="pb-rep" data-rep-key="${escAttr(f.key)}">
      <span class="pb-rep-label">${f.label}</span>
      ${rows || '<p class="pb-rep-empty">Nessuna voce. Aggiungi la prima.</p>'}
      <button type="button" class="pb-rep-add">+ Aggiungi ${escAttr((f.itemLabel ?? "voce").toLowerCase())}</button>
    </div>`;
  }

  function bindRepeater(overlay, f) {
    const wrap = overlay.querySelector(`[data-rep-key="${CSS.escape(f.key)}"]`);
    if (!wrap) return;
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
      return Array.from(wrap.querySelectorAll(".pb-rep-item")).map(row => {
        const obj = {};
        f.fields.forEach(sub => {
          const inp = row.querySelector(`[name="rep_${f.key}_${row.dataset.idx}.${sub.key}"]`);
          if (inp) obj[sub.key] = inp.value;
        });
        return obj;
      });
    }
    function addItem(item) {
      // Riumonta la lista con l'elemento aggiunto in coda.
      const list = collect();
      list.push(item);
      wrap.outerHTML = repeaterHtml(f, list);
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
      wrap.outerHTML = repeaterHtml(f, list);
      bindRepeater(overlay, f);
    });
  }

  function openPropsEditor(block, idx) {
    const def = BLOCK_DEFS.find(d => d.type === block.type);
    if (!def) return;
    const hasRep = (def.fields ?? []).some(f => f.kind === "repeater");
    const overlay = document.createElement("div");
    overlay.className = "pb-overlay";
    overlay.innerHTML = `<div class="pb-panel${hasRep ? " pb-panel-wide" : ""}">
      <h3>Modifica: ${def.label}</h3>
      <form id="pbPropsForm">${def.fields.map(f => {
        const v = block.props?.[f.key];
        if (f.kind === "repeater") return repeaterHtml(f, v);
        const val = v ?? "";
        return fieldHtml(f, val, "");
      }).join("")}
      <div class="pb-actions"><button type="submit">Salva</button><button type="button" class="pb-cancel">Annulla</button></div></form>
    </div>`;
    document.body.appendChild(overlay);

    // Upload per i campi semplici con upload:true (es. Immagine.src).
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

    // Bind dei repeater.
    (def.fields ?? []).forEach(f => { if (f.kind === "repeater") bindRepeater(overlay, f); });

    overlay.querySelector(".pb-cancel").onclick = () => overlay.remove();
    overlay.querySelector("#pbPropsForm").onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      def.fields.forEach(f => {
        if (f.kind === "repeater") {
          // collect() è dentro bindRepeater: qui rileggiamo gli item dal DOM.
          const wrap = overlay.querySelector(`[data-rep-key="${CSS.escape(f.key)}"]`);
          const list = [];
          if (wrap) wrap.querySelectorAll(".pb-rep-item").forEach(row => {
            const obj = {};
            f.fields.forEach(sub => {
              const inp = row.querySelector(`[name="rep_${f.key}_${row.dataset.idx}.${sub.key}"]`);
              if (inp) obj[sub.key] = inp.value;
            });
            list.push(obj);
          });
          block.props[f.key] = list;
        } else {
          let v = fd.get(f.key);
          if (f.kind === "number") v = Number(v) || 0;
          block.props[f.key] = v;
        }
      });
      overlay.remove(); render(); persist();
    };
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
  }

  render(); persist();
}
