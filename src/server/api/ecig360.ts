import pkg from "@prisma/client";
const { Prisma } = pkg;
import { prisma, getOrCreateCategoryId, getOrCreateBrandId, getOrCreateSupplierId } from "../db.ts";

export { getOrCreateCategoryId, getOrCreateBrandId, getOrCreateSupplierId };

const BASE = (process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net").trim() as string;

function getKEY(): string {
  return (process.env.ECIG360_API_KEY ?? "").trim();
}

// Nota: la chiave viene letta a ogni richiesta da getKEY() sopra.

// Dimensione massima dei batch di update/create entro un singolo transaction.
// Al di sopra, MariaDB adapter abortisce il transaction dopo 5s ("transaction expired").
const CHUNK = 100;

// ---------------------------------------------------------------------------
// Helpers upsert — delegati a db.ts (che ha il client inizializzato con adapter).
// ---------------------------------------------------------------------------

async function upsertCategory(name: string): Promise<number> { return getOrCreateCategoryId(name); }
async function upsertBrand(name: string): Promise<number> { return getOrCreateBrandId(name); }
async function upsertSupplier(name: string): Promise<number> { return getOrCreateSupplierId(name); }

// ---------------------------------------------------------------------------
// Interfacce risposta ECIG360
// ---------------------------------------------------------------------------

interface EcigArticle {
  reference: string; name?: string; price?: number | string;
  giacenza?: number | string; eans?: string[]; marca?: string;
  categoria?: string; fornitore?: string; img_url?: string | null; unity?: string;
}

interface EcigResponse { articoli: EcigArticle[] }

// Converte safely il campo `giacenza` da ECIG360 — può essere number o stringa.
export function parseStock(val: unknown): number {
  if (val == null || val === "") return 0;
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

// ---------------------------------------------------------------------------
// Upsert prodotti (full catalog) + update estoque per tutti gli store
// ---------------------------------------------------------------------------

/** Recupera il catalogo ECIG360 di un negozio (ecigId). Crea/aggiorna prodotti e giacenze.
 *  OPTIMIZATION: batch Prisma $transaction (riduce ~8k round-trip a poche transazioni).
 *  DEBUG: restituisce un campo `debug` con URL, status e preview della risposta.
 */
export async function fetchProducts(ecigId: number): Promise<{ count: number; created: number; updated: number; debug?: { url: string; status: number; bodyPreview: string; articles: Array<{ ref: string; name?: string; ean?: string | null; ecigImageUrl?: string; stock: number }> } }> {
  if (!getKEY()) throw new Error("ECIG360_API_KEY non configurata (aggiungere ECIG360_API_KEY nel file .env e riavviare il server).");
  const url = `${BASE}/collegamenti-esterni/snella/${ecigId}`;
  console.log(`[sync-products] → ${url} | token: ${getKEY().slice(0, 35)}...`);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${getKEY()}`, "Accept": "application/json" },
    httpVersion: "H1_1",  // forza HTTP/1.1 (Docker → ECIG360 via HTTPS/2 fallisce su alcuni endpoint)
  });

  const status = res.status;
  let bodyPreview = "";
  try { bodyPreview = (await res.clone().text()).slice(0, 512); } catch { /* ignore */ }

  if (!res.ok) throw new Error(`ECIG360 ${status}: ${bodyPreview}`);
  const json: EcigResponse = await res.json();

  // Supporta entrambi gli formati ECIG360:
  //   { articoli: [...] }          (top-level, senza wrapper)
  //   { data: { articoli: [...] } } (con wrapper `data`)
  const articles = Array.isArray((json as any).articoli) ? (json as any).articoli
               : Array.isArray((json as any)?.data?.articoli) ? (json as any).data.articoli
               : [];

  if (!articles.length) throw new Error("Formato risposta ECIG360 non valido (manca articoli, response: " + bodyPreview.slice(0, 512) + ")");

  const articoli = articles as EcigArticle[];
  let created = 0, updated = 0;

  // Pre-carica gli store (solo quelli con ecigId > 0, valore 0 = nessun negozio ECIG360)
  const stores = await prisma.store.findMany({ where: { ecigId: { gt: 0 } }, select: { id: true, ecigId: true } });

  // BATCH LOOKUP: 1 query per tutti gli articoli invece di N findUnique().
  const refs = (articoli as any[]).map((a: EcigArticle) => String(a.reference ?? "").trim()).filter(Boolean);
  const existingMap = new Map<string, { id: number; categoryId?: number | null; brandId?: number | null }>();
  if (refs.length) {
    const existing = await prisma.product.findMany({ where: { ecigReference: { in: refs } }, select: { id: true, ecigReference: true, categoryId: true, brandId: true } });
    for (const p of existing) existingMap.set(String(p.ecigReference ?? ""), { id: p.id, categoryId: p.categoryId ?? 0, brandId: p.brandId ?? 0 });
  }

  // Colleziona tutte le operazioni in memoria (nessuna query DB dentro il loop).
  const productCreates: Array<{ ecigReference: string; name: string; price: number; categoryId: number; brandId?: number | null; supplierId?: number | null; ean?: string | null; ecigImageUrl?: string }> = [];
  const productUpdates: Array<{ id: number; name: string; price: number; categoryId?: number | null; brandId?: number | null; supplierId?: number | null; ean?: string | null; ecigImageUrl?: string }> = [];
  const invCreates: Array<{ refIndex: number; ecigId: number; stock: number }> = [];  // refIndex → crea new product inventory
  const invUpdates: Array<{ productId: number; ecigId: number; stock: number }> = [];  // existing → update inventory
  const debugArticles: Array<{ ref: string; name?: string; ean?: string | null; ecigImageUrl?: string; stock: number }> = [];

  for (let i = 0; i < articoli.length; i++) {
    const a = articles[i] as EcigArticle;
    const ref = String(a.reference ?? "").trim();
    if (!ref) continue;

    const price  = typeof a.price === "number" ? a.price : parseFloat(String(a.price)) ?? 0;
    const stock  = (a.giacenza != null && a.giacenza !== "") ? (Number(a.giacenza) || 0) : 0;
    const catId  = await upsertCategory(String(a.categoria ?? ""));
    const brandId = await upsertBrand(String(a.marca ?? ""));
    const supplierId = a.fornitore ? await upsertSupplier(String(a.fornitore)) : null;
    const ean = (a.eans?.[0] ?? null) as string | null;
    const ecigImageUrl = a.img_url ?? "";

    // Log debug per-articolo (per la modale Sync).
    debugArticles.push({ ref, name: a.name ?? "", ean, ecigImageUrl, stock });

    const existing = existingMap.get(ref);
    if (existing) {
      productUpdates.push({ id: existing.id, name: a.name ?? "", price, categoryId: catId, brandId, supplierId, ean, ecigImageUrl });
      updated++;

      // Esistente: update estoque su tutti gli store.
      for (const s of stores) {
        invUpdates.push({ productId: existing.ecigReference!, ecigId: (s.ecigId ?? 0), stock });
      }

    } else {
      // Nuovo: salva il refIndex per mappare l'ID dopo la batch create.
      productCreates.push({ ecigReference: ref, name: a.name ?? "", price, categoryId: catId, brandId, supplierId, ean, ecigImageUrl });
      created++;

      // Raccogliamo le operazioni estoque per i nuovi (placeholder refIndex).
      for (const s of stores) {
        invCreates.push({ refIndex: productCreates.length - 1, ecigId: (s.ecigId ?? 0), stock });
      }
    }
  }

  // BATTUZIONE 1: crea tutti i prodotti con $transaction (id recuperati).
  let newIds: number[] = [];
  const mappedInvCreates: Array<{ productId: string; ecigId: number; stock: number }> = [];
  if (productCreates.length) {
    for (let i = 0; i < productCreates.length; i += CHUNK) {
      const chunkCreated = await prisma.$transaction(productCreates.slice(i, i + CHUNK).map(pc => prisma.product.create({ data: { ecigReference: pc.ecigReference, name: pc.name, price: Prisma.Decimal(`${pc.price.toFixed(2)}`), categoryId: pc.categoryId ?? undefined, brandId: pc.brandId ?? undefined, supplierId: pc.supplierId ?? undefined, ean: pc.ean ?? undefined, ecigImageUrl: (pc.ecigImageUrl || "") } })));
      newIds.push(...chunkCreated.map(p => p.id));
    }

    // Mappiamo refIndex → productId numerico per le operazioni estoque dei prodotti nuovi.
    for (const c of invCreates) {
      const prodId = newIds[c.refIndex];
      if (prodId && prodId > 0) {
        const p = await prisma.product.findUnique({ where: { id: prodId } });
        if (p) mappedInvCreates.push({ productId: p.ecigReference!, ecigId: c.ecigId, stock: c.stock });
      } else {
        const p = await prisma.product.findFirst({ where: { ecigReference: productCreates[c.refIndex].ecigReference } });
        if (p) mappedInvCreates.push({ productId: p.ecigReference!, ecigId: c.ecigId, stock: c.stock });
      }
    }
  }

  // BATTUZIONE 2: aggiorna prodotti, a blocchi di N (evita il timeout di 5s del transaction su MariaDB adapter).
  if (productUpdates.length) {
    for (let i = 0; i < productUpdates.length; i += CHUNK) {
      await prisma.$transaction(productUpdates.slice(i, i + CHUNK).map(pu => prisma.product.update({ where: { id: pu.id }, data: { name: pu.name, price: Prisma.Decimal(`${pu.price.toFixed(2)}`), categoryId: pu.categoryId ?? undefined, brandId: pu.brandId ?? undefined, supplierId: pu.supplierId ?? undefined, ean: pu.ean ?? undefined, ecigImageUrl: (pu.ecigImageUrl || "") } })));
    }
  }

  // BATTUZIONE 3: estoque batch (crea nuovi + aggiorna/esistenti con upsert), a blocchi di N.
  if (mappedInvCreates.length) {
    for (let i = 0; i < mappedInvCreates.length; i += CHUNK) {
      await prisma.$transaction(mappedInvCreates.slice(i, i + CHUNK).map(c => prisma.storeInventory.create({ data: c })));
    }
  }
  if (invUpdates.length) {
    for (let i = 0; i < invUpdates.length; i += CHUNK) {
      const chunk = invUpdates.slice(i, i + CHUNK);

      await prisma.$transaction(async (tx) => {
        for (const u of chunk) {
          const existing = await tx.storeInventory.findFirst({ where: { productId: u.productId, ecigId: u.ecigId } });
          if (existing) {
            await tx.storeInventory.update({ where: { productId_ecigId: { productId: u.productId, ecigId: u.ecigId } }, data: { stock: u.stock } });
          } else {
            await tx.storeInventory.create({ data: { productId: u.productId, ecigId: u.ecigId, stock: u.stock } });
          }
        }
      });
    }
  }

  return { count: articles.length, created, updated, debug: { url, status, bodyPreview, articles: debugArticles } };
}

/** Aggiorna solo le giacenze (non crea prodotti). */
export async function fetchStock(ecigId: number): Promise<{ count: number }> {
  const url = `${BASE}/collegamenti-esterni/giacenze/${ecigId}`;
  console.log(`[sync-stock] → ${url} | token: ${getKEY().slice(0, 35)}...`);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${getKEY()}`, "Accept": "application/json" }, httpVersion: "H1_1" });

  if (!res.ok) throw new Error(`ECIG360 ${res.status}: ${await res.text()}`);
  const json: EcigResponse = await res.json();

  // Supporta tutti i formati ECIG360:
  //   { articoli: [...] }          (top-level, senza wrapper)
  //   { data: { articoli: [...] } } (con wrapper `data`)
  //   { data: [ ... ] }             (giacenze: array piatto sotto `data`)
  const articles = Array.isArray((json as any).articoli) ? (json as any).articoli
               : Array.isArray((json as any)?.data?.articoli) ? (json as any).data.articoli
               : Array.isArray((json as any)?.data) ? (json as any).data
               : [];

  if (!articles.length) throw new Error("Formato risposta ECIG360 non valido (manca articoli, response: " + JSON.stringify(json).slice(0, 512) + ")");

  const articoli = articles as EcigArticle[];
  let count = 0;

  const stores = await prisma.store.findMany({ where: { ecigId: { gt: 0 } }, select: { id: true, ecigId: true } });

  for (const a of articoli) {
    const ref = String(a.reference ?? "").trim();
    if (!ref) continue;

    const stock = parseStock(a.giacenza);
    const product = await prisma.product.findFirst({ where: { ecigReference: ref } });
    if (!product) continue;

    for (const s of stores) {
      const eId = s.ecigId ?? 0;
      const inv = await prisma.storeInventory.findFirst({ where: { productId: product.ecigReference!, ecigId: eId } });
      if (inv) await prisma.storeInventory.update({ where: { productId_ecigId: { productId: product.ecigReference!, ecigId: eId } }, data: { stock } });
      else await prisma.storeInventory.create({ data: { productId: product.ecigReference!, ecigId: eId, stock } });
    }
    count++;
  }

  return { count };
}
