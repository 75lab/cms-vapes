import { type APIRoute } from "astro";
import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../../../server/db.ts";
import { getTokenFromCookie, isAdmin } from "../../../server/auth.ts";

// Libreria media per i campi immagine del page builder: elenca i file già
// caricati (DATA_DIR/uploads, come /api/upload) e consente dieliminarli se
// non sono referenziati da nessuna pagina. Auth: come /api/upload.

// Stessa whitelist della rotta di serving src/pages/uploads/[file].ts.
const ALLOWED_EXT = new Set([".jpg", ".png", ".webp", ".gif"]);

function uploadsDir(): string {
  return process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR, "uploads")
    : path.resolve(import.meta.env.PROD ? "dist/client/uploads" : "public/uploads");
}

function validName(name: string): boolean {
  return name === path.basename(name) && /^[A-Za-z0-9_.-]+$/.test(name) && ALLOWED_EXT.has(path.extname(name).toLowerCase());
}

export const GET: APIRoute = async ({ request }) => {
  const auth = getTokenFromCookie(request.headers.get("cookie") ?? undefined);
  if (!auth || !isAdmin(auth.role)) {
    return new Response(JSON.stringify({ error: "Non autorizzato" }), { status: 401 });
  }

  let entries: string[] = [];
  try {
    entries = await readdir(uploadsDir());
  } catch {
    // Directory assente (nessuna upload mai fatta): libreria vuota.
  }

  const media: { name: string; url: string; mtime: number }[] = [];
  for (const name of entries) {
    if (!validName(name)) continue;
    try {
      const s = await stat(path.join(uploadsDir(), name));
      if (!s.isFile()) continue;
      media.push({ name, url: `/uploads/${name}`, mtime: s.mtimeMs });
    } catch {
      // File sparito tra readdir e stat:.skip
    }
  }
  media.sort((a, b) => b.mtime - a.mtime);

  return new Response(JSON.stringify({ media }), { status: 200, headers: { "Content-Type": "application/json" } });
};

export const DELETE: APIRoute = async ({ request }) => {
  const auth = getTokenFromCookie(request.headers.get("cookie") ?? undefined);
  if (!auth || !isAdmin(auth.role)) {
    return new Response(JSON.stringify({ error: "Non autorizzato" }), { status: 401 });
  }

  const name = new URL(request.url).searchParams.get("name") ?? "";
  if (!validName(name)) {
    return new Response(JSON.stringify({ error: "Nome file non valido" }), { status: 400 });
  }

  // Uso: l'immagine si elimina solo se nessuna pagina la referenzia nei blocchi.
  const url = `/uploads/${name}`;
  const contents = await prisma.content.findMany({ select: { title: true, content: true } });
  const usedBy = contents
    .filter((c) => JSON.stringify(c.content ?? "").includes(url))
    .map((c) => c.title);
  if (usedBy.length) {
    return new Response(JSON.stringify({ error: `Immagine usata in: ${usedBy.join(", ")}` }), { status: 409 });
  }

  try {
    await unlink(path.join(uploadsDir(), name));
  } catch {
    return new Response(JSON.stringify({ error: "File non trovato" }), { status: 404 });
  }
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } });
};