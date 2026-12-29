import { type APIRoute } from "astro";
import { readFile } from "node:fs/promises";
import path from "node:path";

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

// Serving delle upload. In produzione i file vivono su DATA_DIR/uploads (il
// dist viene ricreato a ogni deploy), in dev su public/uploads — stessa risoluzione
// dell'endpoint di upload. I nomi file sono generati dall'endpoint (timestamp +
// random); la whitelist sotto blocca traversal e nomi arbitrari.
export const GET: APIRoute = async ({ params }) => {
  const name = params.file ?? "";
  const ext = path.extname(name).toLowerCase();
  if (!/^[A-Za-z0-9_-]+$/.test(path.basename(name, ext)) || !TYPES[ext]) {
    return new Response(null, { status: 404 });
  }
  const dir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR, "uploads")
    : path.resolve(import.meta.env.PROD ? "dist/client/uploads" : "public/uploads");
  let data: Buffer;
  try {
    data = await readFile(path.join(dir, name));
  } catch {
    return new Response(null, { status: 404 });
  }
  // Nomi unici (timestamp+random) → cache immutabile senza invalidazione.
  return new Response(data, {
    headers: {
      "Content-Type": TYPES[ext],
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};