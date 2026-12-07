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
      { key: "items", label: "Voci (JSON: [{title, description}])", kind: "json" },
      { key: "gridType", label: "Tipo", kind: "select", options: [["card","Card"],["list","Lista"]] } ] },
  { type: "columns", label: "Colonne", icon: "\u25A5", fields: [
      { key: "cols", label: "Numero colonne (2 o 3)", kind: "number" },
      { key: "items", label: "Voci (JSON: [{title, body}])", kind: "json" } ] },
  { type: "cta",     label: "Pulsante CTA", icon: "\u{1F518}", fields: [
      { key: "text", label: "Testo", kind: "text", required: true },
      { key: "url", label: "URL", kind: "text", required: true },
      { key: "variant", label: "Stile", kind: "select", options: [["primary","Primario"],["secondary","Secondario"]] } ] },
  { type: "divider", label: "Separatore", icon: "\u2014", fields: [] },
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
    (def?.fields ?? []).forEach(f => { if (f.kind === "json") props[f.key] = []; else if (f.required) props[f.key] = ""; });
    blocks.push({ type, props });
    render(); persist();
  }

  function openPropsEditor(block, idx) {
    const def = BLOCK_DEFS.find(d => d.type === block.type);
    if (!def) return;
    const overlay = document.createElement("div");
    overlay.className = "pb-overlay";
    overlay.innerHTML = `<div class="pb-panel">
      <h3>Modifica: ${def.label}</h3>
      <form id="pbPropsForm">${def.fields.map(f => {
        const v = block.props?.[f.key];
        const val = f.kind === "json" ? JSON.stringify(v ?? [], null, 1) : (v ?? "");
        if (f.kind === "select") return `<label>${f.label}<select name="${f.key}">${f.options.map(([ov, ol]) => `<option value="${ov}" ${String(val)===ov?"selected":""}>${ol}</option>`).join("")}</select></label>`;
        if (f.kind === "textarea" || f.kind === "json") return `<label>${f.label}<textarea name="${f.key}" rows="4">${val}</textarea></label>`;
        const extra = f.upload ? ' <button type="button" class="pb-upload">Carica</button>' : "";
        return `<label>${f.label}${extra}<input type="${f.kind === "number" ? "number" : "text"}" name="${f.key}" value="${String(val).replace(/"/g,"&quot;")}" /></label>`;
      }).join("")}
      <div class="pb-actions"><button type="submit">Salva</button><button type="button" class="pb-cancel">Annulla</button></div></form>
    </div>`;
    document.body.appendChild(overlay);

    const uploadBtn = overlay.querySelector(".pb-upload");
    if (uploadBtn) {
      uploadBtn.onclick = async () => {
        const inp = overlay.querySelector('input[name="src"]');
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
    }

    overlay.querySelector(".pb-cancel").onclick = () => overlay.remove();
    overlay.querySelector("#pbPropsForm").onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      def.fields.forEach(f => {
        let v = fd.get(f.key);
        if (f.kind === "json") { try { v = JSON.parse(String(v)); } catch { alert("JSON non valido per: " + f.label); return; } }
        else if (f.kind === "number") v = Number(v) || 0;
        block.props[f.key] = v;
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
