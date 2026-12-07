/**
 * One-shot: converte i `body` testuali esistenti nel nuovo campo JSON `content`.
 * Ogni body non vuoto diventa un singolo blocco { type: "text", props: { body } }.
 * I record con content già popolato vengono saltati (idempotente).
 */
const fs = await import("node:fs");
for (const line of fs.readFileSync(new URL("../.env", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}

const { prisma } = await import("../src/server/db.ts");

const rows = await prisma.$queryRawUnsafe<Array<{ id: number; body: string | null; content: unknown }>>(
  "SELECT id, body, content FROM Content",
);

let converted = 0, skipped = 0;
for (const r of rows) {
  const c = r.content == null ? "" : String(r.content).trim();
  if (c !== "" && c !== "null") { skipped++; continue; }
  const blocks = r.body && r.body.trim() ? [{ type: "text", props: { body: r.body } }] : [];
  await prisma.$executeRawUnsafe(
    "UPDATE Content SET content = ? WHERE id = ?",
    JSON.stringify(blocks), r.id,
  );
  converted++;
}

console.log(`Content totali: ${rows.length} | convertiti: ${converted} | saltati (già JSON): ${skipped}`);
await prisma.$disconnect();
