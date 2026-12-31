import { type APIRoute } from "astro";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { getTokenFromCookie, isAdmin } from "../../../server/auth.ts";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

// Whitelist mime -> estensione. Niente altro passa.
const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export const POST: APIRoute = async ({ request }) => {
  // Solo admin autenticato.
  const auth = getTokenFromCookie(request.headers.get("cookie") ?? undefined);
  if (!auth || !isAdmin(auth.role)) {
    return new Response(JSON.stringify({ error: "Non autorizzato" }), { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return new Response(JSON.stringify({ error: "Nessun file ricevuto (campo 'file')" }), { status: 400 });
  }

  if (file.size === 0) {
    return new Response(JSON.stringify({ error: "File vuoto" }), { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return new Response(JSON.stringify({ error: `File troppo grande (max ${MAX_BYTES / 1024 / 1024} MB)` }), { status: 413 });
  }

  const ext = ALLOWED[file.type];
  if (!ext) {
    return new Response(JSON.stringify({ error: `Tipo non ammesso: ${file.type}` }), { status: 415 });
  }

  // In produzione si scrive su DATA_DIR/uploads: dist/client viene ricreato a ogni
  // deploy e le upload verrebbero perse (DATA_DIR sopravvive). Il serving di questi
  // file è la rotta src/pages/uploads/[file].ts, che legge dalla stessa directory.
  // Senza DATA_DIR (dev locale) si continua a scrivere in public/uploads, servito
  // direttamente da Astro.
  const dir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR, "uploads")
    : path.resolve(import.meta.env.PROD ? "dist/client/uploads" : "public/uploads");
  await mkdir(dir, { recursive: true });

  const buf = Buffer.from(await file.arrayBuffer());

  // Dedup per contenuto: ricaricare la stessa immagine restituisce l'URL del
  // file già presente senza crearne un duplicato (la libreria si gestisce,
  // non si accumula). Confronto sha256 tra i file della stessa estensione.
  const hash = crypto.createHash("sha256").update(buf).digest("hex");
  try {
    for (const f of await readdir(dir)) {
      if (!f.endsWith(ext)) continue;
      const existing = await readFile(path.join(dir, f));
      if (crypto.createHash("sha256").update(existing).digest("hex") === hash) {
        return new Response(JSON.stringify({ ok: true, url: `/uploads/${f}`, reused: true }), { status: 201 });
      }
    }
  } catch {
    // Se lo scan fallisce si procede comunque con l'upload normale.
  }

  // Nome file generato: mai fidarsi del nome originale (path traversal, collisioni).
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  await writeFile(path.join(dir, name), buf);

  return new Response(JSON.stringify({ ok: true, url: `/uploads/${name}` }), { status: 201 });
};
