import { prisma } from "../../server/db.ts";

const BASE = (process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net") as string;
const KEY  = (process.env.ECIG360_API_KEY ?? "") as string;

// ---------------------------------------------------------------------------
// Helpers upsert (congelano l'ID a partire da name → slug)
// ---------------------------------------------------------------------------

async function upsertCategory(name: string): Promise<number> {
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
  const cat = await prisma.category.upsert({ where: { slug }, update: { name }, create: { name, slug } });
  return cat.id;
}

async function upsertBrand(name: string): Promise<number> {
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
  const brand = await prisma.brand.upsert({ where: { slug }, update: { name }, create: { name, slug } });
  return brand.id;
}

async function upsertSupplier(name: string): Promise<number> {
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
  const supplier = await prisma.supplier.upsert({ where: { slug }, update: { name }, create: { name, slug } });
  return supplier.id;
}

// ---------------------------------------------------------------------------
// Interfacce risposta ECIG360
// ---------------------------------------------------------------------------

interface EcigArticle {
  reference: string; name?: string; price?: number | string;
  giacenza?: number | string; eans?: string[]; marca?: string;
  categoria?: string; fornitore?: string; img_url?: string | null; unity?: string;
}

interface EcigResponse { articoli: EcigArticle[] }

// ---------------------------------------------------------------------------
// Upsert prodotti (full catalog) + update estoque per tutti gli store
// ---------------------------------------------------------------------------

/** Recupera il catalogo ECIG360 di un negozio (ecigId). Crea/aggiorna prodotti e giacenze.
 *  OPTIMIZATION: batch Prisma $transaction (riduce ~8k round-trip a poche transazioni).
 *  DEBUG: restituisce un campo `debug` con URL, status e preview della risposta.
 */
export async function fetchProducts(ecigId: number): Promise<{ count: number; created: number; updated: number; debug?: { url: string; status: number; bodyPreview: string } }> {
  const url = `${BASE}/collegamenti-esterni/snella/${ecigId}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });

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
  const productCreates: Array<{ ecigReference: string; name: string; price: number; categoryId: number; brandId?: number | null; supplierId?: number | null }> = [];
  const productUpdates: Array<{ id: number; name: string; price: number; categoryId?: number | null; brandId?: number | null; supplierId?: number | null }> = [];
  const invCreates: Array<{ refIndex: number; ecigId: number; stock: number }> = [];  // refIndex → crea new product inventory
  const invUpdates: Array<{ productId: number; ecigId: number; stock: number }> = [];  // existing → update inventory

  for (let i = 0; i < articoli.length; i++) {
    const a = articoli[i] as EcigArticle;
    const ref = String(a.reference ?? "").trim();
    if (!ref) continue;

    const price  = typeof a.price === "number" ? a.price : parseFloat(String(a.price)) ?? 0;
    const stock  = typeof a.giacenza === "number" ? a.giacenza : 0;
    const catId  = await upsertCategory(String(a.categoria ?? ""));
    const brandId = await upsertBrand(String(a.marca ?? ""));
    const supplierId = a.fornitore ? await upsertSupplier(String(a.fornitore)) : null;

    const existing = existingMap.get(ref);
    if (existing) {
      productUpdates.push({ id: existing.id, name: a.name ?? "", price, categoryId: catId, brandId, supplierId });
      updated++;

      // Esistente: update estoque su tutti gli store.
      for (const s of stores) {
        invUpdates.push({ productId: existing.id, ecigId: (s.ecigId ?? 0), stock });
      }

    } else {
      // Nuovo: salva il refIndex per mappare l'ID dopo la batch create.
      productCreates.push({ ecigReference: ref, name: a.name ?? "", price, categoryId: catId, brandId, supplierId });
      created++;

      // Raccogliamo le operazioni estoque per i nuovi (placeholder refIndex).
      for (const s of stores) {
        invCreates.push({ refIndex: productCreates.length - 1, ecigId: (s.ecigId ?? 0), stock });
      }
    }
  }

  // BATTUZIONE 1: crea tutti i prodotti con $transaction (id recuperati).
  let newIds: number[] = [];
  const mappedInvCreates: Array<{ productId: number; ecigId: number; stock: number }> = [];
  if (productCreates.length) {
    const createdProducts = await prisma.$transaction(
      productCreates.map(pc => prisma.product.create({ data: pc as any }))
    );
    newIds = createdProducts.map(p => p.id);

    // Mappiamo refIndex → productId per le operazioni estoque dei prodotti nuovi.
    for (const c of invCreates) {
      const prodId = newIds[c.refIndex];
      if (prodId && prodId > 0) {
        mappedInvCreates.push({ productId: prodId, ecigId: c.ecigId, stock: c.stock });
      } else {
        const p = await prisma.product.findFirst({ where: { ecigReference: productCreates[c.refIndex].ecigReference } });
        if (p) mappedInvCreates.push({ productId: p.id, ecigId: c.ecigId, stock: c.stock });
      }
    }
  }

  // BATTUZIONE 2: aggiorna prodotti con $transaction.
  if (productUpdates.length) {
    await prisma.$transaction(
      productUpdates.map(pu => prisma.product.update({ where: { id: pu.id }, data: pu as any }))
    );
  }

  // BATTUZIONE 3: estoque batch (crea + aggiorna).
  if (mappedInvCreates.length) {
    await prisma.$transaction(mappedInvCreates.map(c => prisma.storeInventory.create({ data: c as any })));
  }
  if (invUpdates.length) {
    await prisma.$transaction(invUpdates.map(u => prisma.storeInventory.update({ where: { productId_ecigId: { productId: u.productId, ecigId: u.ecigId } }, data: { stock: u.stock as number } })));
  }

  return { count: articoli.length, created, updated, debug: { url, status, bodyPreview } };
}

/** Aggiorna solo le giacenze (non crea prodotti). */
export async function fetchStock(ecigId: number): Promise<{ count: number }> {
  const url = `${BASE}/collegamenti-esterni/giacenze/${ecigId}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });

  if (!res.ok) throw new Error(`ECIG360 ${res.status}: ${await res.text()}`);
  const json: EcigResponse = await res.json();

  // Supporta entrambi gli formati.
  const articles = Array.isArray((json as any).articoli) ? (json as any).articoli
               : Array.isArray((json as any)?.data?.articoli) ? (json as any).data.articoli
               : [];

  if (!articles.length) throw new Error("Formato risposta ECIG360 non valido (manca articoli, response: " + JSON.stringify(json).slice(0, 512) + ")");

  const articoli = articles as EcigArticle[];
  let count = 0;

  const stores = await prisma.store.findMany({ where: { ecigId: { gt: 0 } }, select: { id: true, ecigId: true } });

  for (const a of articoli) {
    const ref = String(a.reference ?? "").trim();
    if (!ref) continue;

    const stock = typeof a.giacenza === "number" ? a.giacenza : 0;
    const product = await prisma.product.findFirst({ where: { ecigReference: ref } });
    if (!product) continue;

    for (const s of stores) {
      const eId = s.ecigId ?? 0;
      const inv = await prisma.storeInventory.findFirst({ where: { productId: product.id, ecigId: eId } });
      if (inv) await prisma.storeInventory.update({ where: { productId_ecigId: { productId: product.id, ecigId: eId } }, data: { stock } });
      else await prisma.storeInventory.create({ data: { productId: product.id, ecigId: eId, stock } });
    }
    count++;
  }

  return { count };
}
