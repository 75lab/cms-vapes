import { type APIRoute } from "astro";
import { mkdir, writeFile } from "node:fs/promises";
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

  // Nome file generato: mai fidarsi del nome originale (path traversal, collisioni).
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

  // In produzione il server Astro serve gli statici da dist/client, non da public/:
  // le upload vanno scritte dove vengono effettivamente servite. In dev Astro
  // serve public/ direttamente, quindi lì si continua a scrivere in public/uploads.
  const dir = path.resolve(import.meta.env.PROD ? "dist/client/uploads" : "public/uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));

  return new Response(JSON.stringify({ ok: true, url: `/uploads/${name}` }), { status: 201 });
};
