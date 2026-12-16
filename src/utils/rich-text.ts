// Valori "rich" dei campi textarea del page builder: l'editor produce HTML con
// una allowlist di tag, ma il contenuto arriva da DB/API e viene quindi
// ripulito dai pattern pericolosi prima del rendering.

const RICH_RE = /<[a-z!/][a-z0-9]*(?:\s[^>]*)?\/?>/i;

// Riconosce solo veri tag HTML: "<3", "a < b" e "<http://x>" restano testo.
export function richHtml(value: unknown): string | null {
  if (typeof value !== "string" || !RICH_RE.test(value)) return null;
  return sanitizeRichHtml(value);
}

function sanitizeRichHtml(html: string): string {
  return html
    .replace(/<\s*(script|style|iframe|object|embed|form)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*\/?\s*(script|style|iframe|object|embed|form)[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, ' $1="#"');
}