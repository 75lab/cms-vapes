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

interface EcigResponse { data: { articoli: EcigArticle[] } }

// ---------------------------------------------------------------------------
// Upsert prodotti (full catalog) + update estoque per tutti gli store
// ---------------------------------------------------------------------------

/** Recupera il catalogo ECIG360 di un negozio (ecigId). Crea/aggiorna prodotti e giacenze.
 *  OPTIMIZATION: pre-load existing products by ecigReference (1 query → O(1) per articolo).
 */
export async function fetchProducts(ecigId: number): Promise<{ count: number; created: number; updated: number }> {
  const url = `${BASE}/collegamenti-esterni/snella/${ecigId}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });

  if (!res.ok) throw new Error(`ECIG360 ${res.status}: ${await res.text()}`);
  const json: EcigResponse = await res.json();
  if (!json.data?.articoli) throw new Error("Formato risposta ECIG360 non valido (manca data.articoli)");

  const articoli = json.data.articoli as EcigArticle[];
  let created = 0, updated = 0;

  // Pre-carica gli store una sola volta
  const stores = await prisma.store.findMany({ where: { ecigId: { not: null } }, select: { id: true, ecigId: true } });

  // BATAH LOOKUP: 1 query per tutti gli articoli invece di N findUnique()
  const refs = (articoli as any[]).map((a: EcigArticle) => String(a.reference ?? "").trim()).filter(Boolean);
  const existingMap = new Map<string, { id: number; categoryId?: number | null; brandId?: number | null }>();
  if (refs.length) {
    const existing = await prisma.product.findMany({ where: { ecigReference: { in: refs } }, select: { id: true, ecigReference: true, categoryId: true, brandId: true } });
    for (const p of existing) existingMap.set(String(p.ecigReference ?? ""), { id: p.id, categoryId: p.categoryId ?? 0, brandId: p.brandId ?? 0 });
  }

  for (const a of articoli) {
    const ref = String(a.reference ?? "").trim();
    if (!ref) continue;

    const price  = typeof a.price === "number" ? a.price : parseFloat(String(a.price)) ?? 0;
    const stock  = typeof a.giacenza === "number" ? a.giacenza : 0;
    const catId  = await upsertCategory(String(a.categoria ?? ""));
    const brandId = await upsertBrand(String(a.marca ?? ""));
    const supplierId = a.fornitore ? await upsertSupplier(String(a.fornitore)) : null;

    const existing = existingMap.get(ref);
    if (existing) {
      await prisma.product.update({ where: { id: existing.id }, data: { name: a.name ?? "", price, categoryId: catId, brandId, supplierId } as any });
      updated++;

    } else {
      await prisma.product.create({ data: { ecigReference: ref, name: a.name ?? "", price, categoryId: catId, brandId, supplierId } as any });
      created++;
    }

    // Aggiorna estoque su tutti gli store (id del prodotto appena creato/aggiornato)
    const prodId = existing?.id ?? (await prisma.product.findUnique({ where: { ecigReference: ref } }))!.id;
    for (const s of stores) {
      const eId = s.ecigId ?? 0;
      const inv = await prisma.storeInventory.findFirst({ where: { productId: prodId, ecigId: eId } });
      if (inv) await prisma.storeInventory.update({ where: { productId_ecigId: { productId: prodId, ecigId: eId } }, data: { stock } });
      else await prisma.storeInventory.create({ data: { productId: prodId, ecigId: eId, stock } });
    }
  }

  return { count: articoli.length, created, updated };
}

/** Aggiorna solo le giacenze (non crea prodotti). */
export async function fetchStock(ecigId: number): Promise<{ count: number }> {
  const url = `${BASE}/collegamenti-esterni/giacenze/${ecigId}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });

  if (!res.ok) throw new Error(`ECIG360 ${res.status}: ${await res.text()}`);
  const json: EcigResponse = await res.json();
  if (!json.data?.articoli) throw new Error("Formato risposta ECIG360 non valido");

  const articoli = json.data.articoli as EcigArticle[];
  let count = 0;

  const stores = await prisma.store.findMany({ where: { ecigId: { not: null } }, select: { id: true, ecigId: true } });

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
