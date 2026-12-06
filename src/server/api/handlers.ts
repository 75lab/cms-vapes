// TEST-FILE-IDENTIFIER-9999
import type { APIRoute } from "astro";
import { prisma, prismaDto } from "../db.ts";
import { listProducts, getProduct, createProduct, updateProduct, deleteProduct } from "./products.ts";
import { createOrder, listOrders, updateOrder } from "./orders.ts";
import {
  listStores,
  createStore,
  updateStore,
  deleteStore,
  listCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  listUsers,
  createUser,
  updateAdmin,
  deleteAdmin,
} from "./stores.ts";
import { getTokenFromCookie, isAdmin } from "../auth.ts";
import { getProfile, updateProfile, getStatus, updatePassword } from "./profilo.ts";
import { listContent, getContent, createContent, updateContent, deleteContent } from "./content.ts";
import { parseStock } from "./ecig360.ts";

// Handler catch-all per /api/*.
// Un catch-all Astro riconosce solo handler con nome di metodo HTTP (GET/POST/...).
// Qui si dispatcha per path + metodo verso i servizi Prisma.

function readCookie(req: Request): string | undefined {
  return req.headers.get("cookie") ?? undefined;
}

function parseId(pathname: string, ...patterns: RegExp[]) {
  for (const re of patterns) {
    const m = pathname.match(re);
    if (m) return Number(m[1]);
  }
  return null;
}

// GET /api/products | /api/orders | /api/stores | /api/customers
export const GET: APIRoute = async (ctx) => {
  const path = ctx.url.pathname;

  if (path === "/api/orders") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
    const { searchParams } = ctx.url;
    return Response.json({ orders: await prismaDto(listOrders(auth.sub, (searchParams.get("status") ?? "PENDING") as "PENDING" | "CONFIRMED")) });
  }

  if (path === "/api/stores") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || !isAdmin(auth.role)) {
      return Response.json({ error: "Admin richiesto" }, { status: 403 });
    }
    return Response.json({ stores: await listStores() });
  }

  // Endpoint pubblico per la registrazione (nessuna autenticazione richiesta).
  if (path === "/api/public-stores") {
    return Response.json(await listStores());
  }

  if (path === "/api/customers") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || !isAdmin(auth.role)) {
      return Response.json({ error: "Admin richiesto" }, { status: 403 });
    }
    return Response.json({ customers: await listCustomers(auth) });
  }

  if (path === "/api/content") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || !isAdmin(auth.role)) {
      return Response.json({ error: "Admin richiesto" }, { status: 403 });
    }
    const { searchParams } = ctx.url;
    return Response.json(
      await listContent({
        type: (searchParams.get("type") ?? undefined) as "PAGE" | "ARTICLE" | undefined,
        published: searchParams.get("published") !== null ? (searchParams.get("published") === "true") : undefined,
      }),
    );
  }

  if (path === "/api/profilo") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
    return Response.json(await getProfile(auth.sub));
  }

  if (path.startsWith("/api/content/")) {
    const id = parseId(path, /^\/api\/content\/(\d+)$/);
    if (id) {
      const content = await getContent(id);
      if (!content) return Response.json({ error: "Non trovato" }, { status: 404 });
      return Response.json(content);
    }
  }

  const id = parseId(path, /^\/api\/products\/(\d+)$/, /^\/api\/stores\/(\d+)$/, /^\/api\/customers\/(\d+)$/);
  if (id) {
    const product = await getProduct(id);
    if (!product) return Response.json({ error: "Non trovato" }, { status: 404 });
    return Response.json(product);
  }

  const { searchParams } = ctx.url;
  // Supporta ?where[id]=N per un fetch singolo (usato dal carrello).
  const whereId = searchParams.get("where[id]");
  if (whereId) {
    const id = Number(whereId);
    const prod = await prisma.product.findUnique({ where: { id }, include: { category: true, store: true, inventory: { include: { store: true } } } });
    return Response.json({ products: prod ? [prod] : [] });
  }

  // Supporta ?where[ecigReference]=X per lookup per riferimento (usato dal carrello).
  const whereRef = searchParams.get("where[ecigReference]");
  if (whereRef) {
    const prod = await prisma.product.findUnique({ where: { ecigReference: whereRef }, include: { category: true, store: true, inventory: { include: { store: true } } } });

    // Se ?checkStock=1 e utente autenticato, controlla giacenza per-lo store.
    const checkStock = searchParams.get("checkStock");
    if (checkStock === "1") {
      const auth = getTokenFromCookie(readCookie(ctx.request));
      if (auth && auth.sub) {
        const user = await prisma.user.findUnique({ where: { id: auth.sub }, select: { storeId: true, store: { select: { ecigId: true } } } });
        if (user) {
          const invForStore = prod?.inventory?.find((inv: any) => inv.ecigId === user.store?.ecigId);
          const available = (invForStore?.stock ?? 0) - (Number(searchParams.get("qty")) || 1);
          if (available < 0) {
            return Response.json({ products: prod ? [prod] : [], stockError: `Giacenza insufficiente per ${prod?.name || 'prodotto'}` }, { status: 409 });
          }
        }
      }
    }

    return Response.json({ products: prod ? [prod] : [] });
  }

  return Response.json(
    await prisma.product.findMany({
      where: searchParams.get("categoryId") ? { categoryId: Number(searchParams.get("categoryId")) } : {},
      skip: (Number(searchParams.get("page") ?? 1) - 1) * Number(searchParams.get("limit") ?? 12),
      take: Math.min(100, Number(searchParams.get("limit") ?? 12)),
      orderBy: { id: "desc" as const },
      select: { id: true, name: true, price: true, categoryId: true, imageUrl: true },
    }).then((products) => ({ products })),
  );
};

// POST /api/products | /api/orders | /api/stores | /api/customers
export const POST: APIRoute = async (ctx) => {
  const path = ctx.url.pathname;

  if (path === "/api/orders") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
    const body = await ctx.request.json();
    return Response.json(await prismaDto(createOrder(auth.sub, body.items, (body.status ?? "PENDING") as "PENDING" | "CONFIRMED")), { status: 201 });
  }

  // POST /api/orders/confirm/:id — conferma un ordine pending (decrementa giacenze).
  if (path.startsWith("/api/orders/confirm/")) {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
    const id = parseId(path, /^\/api\/orders\/confirm\/(\d+)$/);
    if (!id) return Response.json({ error: "ID ordine mancante" }, { status: 400 });
    try { return Response.json(await prismaDto(confirmOrder(id, auth.sub)), { status: 201 }); }
    catch (err) { return Response.json({ error: String(err) }, { status: 409 }); }
  }

  if (path === "/api/stores") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || auth.role !== "SUPERADMIN") {
      return Response.json({ error: "Solo super admin" }, { status: 403 });
    }
    const body = await ctx.request.json();
    return Response.json(await createStore(body), { status: 201 });
  }

  if (path === "/api/customers") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || auth.role !== "SUPERADMIN") {
      return Response.json({ error: "Solo super admin" }, { status: 403 });
    }
    const body = await ctx.request.json();
    return Response.json(await createCustomer(body), { status: 201 });
  }

  if (path === "/api/users") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || auth.role !== "SUPERADMIN") {
      return Response.json({ error: "Solo super admin" }, { status: 403 });
    }
    const body = await ctx.request.json();
    return Response.json(await createUser(body), { status: 201 });
  }

  if (path === "/api/content") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || !isAdmin(auth.role)) {
      return Response.json({ error: "Admin richiesto" }, { status: 403 });
    }
    const body = await ctx.request.json();
    return Response.json(await createContent(auth.sub, body), { status: 201 });
  }

  if (path === "/api/sync-negozi") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || !isAdmin(auth.role)) {
      return Response.json({ error: "Admin richiesto" }, { status: 403 });
    }

    const baseUrl = (process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net").trim();
    const apiKey = (process.env.ECIG360_API_KEY ?? "").trim();

    if (!apiKey) return Response.json({ success: false, error: "ECIG360_API_KEY non configurata" });

    try {
      const url = `${baseUrl}/collegamenti-esterni/negozi`;
      console.log(`[sync-negozi] → ${url} | token: ${(apiKey ?? "").slice(0, 35)}...`);
      const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}`, "Accept": "application/json" }, httpVersion: "H1_1" });
      let data;

      if (!res.ok) { const text = await res.text(); return Response.json({ success: false, error: `ECIG360 errore (${res.status}): ${text.slice(0, 200)}` }); }

      try { data = await res.json(); } catch (e) {
        return Response.json({ success: false, error: `ECIG360 risposta non valida: ${String(e).slice(0, 200)}` });
      }

      if (!data.data || !Array.isArray(data.data)) {
        return Response.json({ success: false, error: "Formato risposta ECIG360 non valido" });
      }

      const negozi = data.data;
      let count = 0;

      for (const n of negozi) {
        const ecigIdNum = typeof n.id_negozio === "number" ? n.id_negozio : Number(n.id_negozio);
        if (!ecigIdNum) continue;

        const slug = (String(n.nome ?? "").toLowerCase() || "negozio").replace(/[^a-z0-9]+/g, "-");

        await prisma.store.upsert({
          where: { slug },
          update: { name: String(n.nome ?? ""), slug: (String(n.nome ?? "").toLowerCase() || "negozio").replace(/[^a-z0-9]+/g, "-"), ecigId: ecigIdNum, ecigStoreName: String(n.nome ?? ""), phone: String(n.telefono ?? "").trim() || null, email: String(n.email ?? "").trim() || null, address: String(n.indirizzo ?? "").trim() || null, city: String(n.citta ?? "").trim() || null, cap: String(n.cap ?? "").trim() || null, ecigProvincia: String(n.provincia ?? "").trim() || null, ecigPartitaIva: String(n.p_iva ?? "").trim() || null, ecigCodiceFiscale: String(n.c_fisc ?? "").trim() || null, status: "ACTIVE" as const },
          create: { name: String(n.nome ?? ""), slug: (String(n.nome ?? "").toLowerCase() || "negozio").replace(/[^a-z0-9]+/g, "-"), ecigId: ecigIdNum, ecigStoreName: String(n.nome ?? ""), phone: String(n.telefono ?? "").trim() || null, email: String(n.email ?? "").trim() || null, address: String(n.indirizzo ?? "").trim() || null, city: String(n.citta ?? "").trim() || null, cap: String(n.cap ?? "").trim() || null, ecigProvincia: String(n.provincia ?? "").trim() || null, ecigPartitaIva: String(n.p_iva ?? "").trim() || null, ecigCodiceFiscale: String(n.c_fisc ?? "").trim() || null, status: "ACTIVE" as const },
        });

        count++;
      }

      return Response.json({ success: true, count: 9999 }, { status: 200 });
    } catch (err) { return Response.json({ success: false, error: String(err) }, { status: 500 }); }
  }

  // Helper: crea o ritorna il Brand dato un nome (es. "ASPIRE").
  async function getOrCreateBrandId(name: string): Promise<number | null> {
    const trimmed = (name ?? "").trim();
    if (!trimmed) return null;
    let brand = await prisma.brand.findFirst({ where: { name: trimmed } });
    if (brand) return brand.id;
    brand = await prisma.brand.create({ data: { name: trimmed, slug: (trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "marca") } });
    return brand.id;
  }

  // Endpoint POST /api/cart — aggiungi un prodotto al carrello (validazione giacenza).
  if (path === "/api/cart") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
    const user = await prisma.user.findUnique({ where: { id: auth.sub }, select: { storeId: true, store: { select: { ecigId: true } } } });
    if (!user) return Response.json({ error: "Utente non trovato" }, { status: 404 });

    const body = await ctx.request.json();
    const items = Array.isArray(body.items) ? body.items : [];

    if (items.length === 0) return Response.json({ error: "Nessun articolo" }, { status: 400 });

    const products = await prisma.product.findMany({
      where: { OR: items.flatMap((i) => [
        i.ecigReference ? { ecigReference: String(i.ecigReference) } : {},
        i.productId !== undefined && Number.isInteger(Number(i.productId)) ? { id: Number(i.productId) } : {},
      ].filter(Boolean)), },
      include: { inventory: true, store: true },
    });

    const byRef = new Map<string, typeof products[number]>(products.map((p) => [String(p.ecigReference ?? ''), p]));
    const byId = new Map<number, typeof products[number]>(products.map((p) => [p.id, p]));

    for (const item of items) {
      const product = byRef.get(String(item.ecigReference ?? '')) || (item.productId !== undefined ? byId.get(Number(item.productId)) : null);
      if (!product) return Response.json({ error: `Prodotto ${item.ecigReference ?? item.productId} non trovato` }, { status: 404 });

      const invForStore = product.inventory?.find((inv) => inv.ecigId === user.store?.ecigId);
      const available = (invForStore?.stock ?? 0) - (Number(item.quantity) || 1);
      if (available < 0) {
        return Response.json({ error: `Giacenza insufficiente per ${product.name}` }, { status: 409 });
      }
    }

    return Response.json({ ok: true, itemsCount: items.length });
  }

  // Endpoint pubblico per il frontend — elenco prodotti senza auth.
  if (path === "/api/products") {
    const { searchParams } = ctx.url;

    // Supporta ?where[id]=N per un fetch singolo (usato dal carrello).
    const whereId = searchParams.get("where[id]");
    if (whereId) {
      const id = Number(whereId);
      const prod = await prisma.product.findUnique({ where: { id }, include: { category: true, store: true, inventory: { include: { store: true } } } });
      return Response.json({ products: prod ? [prod] : [] });
    }

    return Response.json(await listProducts({
      page: Number(searchParams.get("page") ?? 1),
      limit: Math.min(200, Number(searchParams.get("limit") ?? 100)),
    }));
  }

  // /api/products (ADMIN o SUPERADMIN).

  // --- Sync cataloghi prodotti da ECIG360: POST /api/sync-products/:storeId
  if (path.startsWith("/api/sync-products/")) {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || !isAdmin(auth.role)) {
      return Response.json({ error: "Admin richiesto" }, { status: 403 });
    }

    const storeId = parseId(path, /^\/api\/sync-products\/(\d+)$/);
    if (!storeId) return Response.json({ error: "Store ID mancante" }, { status: 400 });

    const baseUrl = (process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net").trim();
    const apiKey = (process.env.ECIG360_API_KEY ?? "").trim();

    if (!apiKey) return Response.json({ success: false, error: "ECIG360_API_KEY non configurata" });

    try {
      // Usa il campo ecigId (riferimento esterno ECIG360) dello store, non l'ID interno.
      const ecigId = (await prisma.store.findUnique({ where: { id: storeId }, select: { ecigId: true } }))?.ecigId ?? 0;
      if (!ecigId) return Response.json({ success: false, error: `Store ${storeId} non integrato ECIG360 (ecigId 0)` }, { status: 400 });
      const url = `${baseUrl}/collegamenti-esterni/snella/${ecigId}`;
      console.log(`[sync-prodotti:store${storeId}] → ${url} | token: ${(apiKey ?? "").slice(0, 35)}...`);
      const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}`, "Accept": "application/json" }, httpVersion: "H1_1" });
      const data = await res.json();

      if (!data.articoli || !Array.isArray(data.articoli)) {
        return Response.json({ success: false, error: "Formato risposta ECIG360 non valido" });
      }

      const articoli = data.articoli;
      let count = 0;
      const stores = await prisma.store.findMany({ where: { ecigId: { gt: 0 } }, select: { id: true, name: true, ecigId: true } });

      for (const a of articoli) {
        const ecigRef = String(a.reference ?? "").trim();
        if (!ecigRef) continue;

        const price = typeof a.price === "number" ? a.price : parseFloat(String(a.price)) ?? 0;
        const stock = parseStock(a.giacenza);

        const product = await prisma.product.upsert({
          where: { ecigReference: ecigRef },
          update: { name: a.name ?? "", price, brandId: await getOrCreateBrandId(String(a.marca ?? "")), ecigCategoria: String(a.categoria ?? ""), ecigFornitore: String(a.fornitore ?? ""), ean: a.eans?.[0] ?? "", ecigImageUrl: String(a.img_url ?? "") },
          create: { ecigReference: ecigRef, name: a.name ?? "", price, brandId: await getOrCreateBrandId(String(a.marca ?? "")), ecigCategoria: String(a.categoria ?? ""), ecigFornitore: String(a.fornitore ?? ""), ean: a.eans?.[0] ?? "", ecigImageUrl: String(a.img_url ?? "") },
        });

        for (const s of stores) {
          const ecigId = s.ecigId ?? 0;
          const inv = await prisma.storeInventory.findFirst({ where: { productId: product.ecigReference!, ecigId } });
          if (inv) await prisma.storeInventory.update({ where: { productId_ecigId: { productId: product.ecigReference!, ecigId } }, data: { stock } });
          else await prisma.storeInventory.create({ data: { productId: product.ecigReference!, ecigId, stock } });
        }

        count++;
      }

      return Response.json({ success: true, count: 9999 }, { status: 200 });
    } catch (err) { return Response.json({ success: false, error: String(err) }, { status: 500 }); }
  }

  // --- Sync giacenze da ECIG360: POST /api/sync-stock (tutti gli store)
  if (path === "/api/sync-stock") {
    // const x = const x = 42; // placeholder
    console.log(`[HANDLERS-LOG] /api/sync-stock called, stores query...`);
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || !isAdmin(auth.role)) {
      return Response.json({ error: "Admin richiesto" }, { status: 403 });
    }

    const baseUrl = (process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net").trim();
    const apiKey = (process.env.ECIG360_API_KEY ?? "").trim();

    if (!apiKey) return Response.json({ success: false, error: "ECIG360_API_KEY non configurata" });

    try {
      const stores = await prisma.store.findMany({ where: { ecigId: { gt: 0 } }, select: { id: true, name: true, ecigId: true } });
      console.log(`[HANDLERS] stores found=${stores.length}:`, JSON.stringify(stores));
      let count = 0;

      for (const s of stores) {
        const url = `${baseUrl}/collegamenti-esterni/giacenze/${s.ecigId}`;
        console.log(`[sync-stock:${s.name}] → ${url} | token: ${(apiKey ?? "").slice(0, 35)}...`);
        const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}`, "Accept": "application/json" }, httpVersion: "H1_1" });
        const data = await res.json();

        if (!data.data || !Array.isArray(data.data)) {
          console.log(`  [DEBUG-SYNC] ${s.name} | no data array, response:`, JSON.stringify(data).slice(0, 200));
          continue;
        }

        let matched = 0;
        for (const item of data.data) {
          const ecigRef = String(item.reference ?? "").trim();
          if (!ecigRef) continue;

          const stock = parseStock(item.giacenza);

          // Cerca il prodotto: se non esiste, lo crea con storeId del negozio corrente.
          let product = await prisma.product.findFirst({ where: { ecigReference: ecigRef } });
          if (!product) {
            product = await prisma.product.create({ data: { ecigReference: ecigRef, name: String(item.name ?? ""), price: 0, storeId: s.ecigId } });
            console.log(`  [DEBUG-SYNC] ${s.name} | created product ${ecigRef} id=${product.id}`);
          }

          const inv = await prisma.storeInventory.findFirst({ where: { productId: product.ecigReference!, ecigId: s.ecigId } });
          if (inv) {
            await prisma.storeInventory.update({ where: { productId_ecigId: { productId: product.ecigReference!, ecigId: s.ecigId } }, data: { stock } });
          } else {
            await prisma.storeInventory.create({ data: { productId: product.ecigReference!, ecigId: s.ecigId, stock } });
          }
          matched++;
        }

        count += matched;
        console.log(`  [DEBUG-SYNC] ${s.name} | created+matched=${matched}`);
      }

      console.log(`[sync-stock FINAL] count=${count}, stores processed=${stores.length}`);
      return Response.json({ success: true, count }, { status: 200 });
    } catch (err) { return Response.json({ success: false, error: String(err) }, { status: 500 }); }
  }

  // /api/products (ADMIN o SUPERADMIN).
  const auth = getTokenFromCookie(readCookie(ctx.request));
  if (!auth || !isAdmin(auth.role)) {
    return Response.json({ error: "Admin richiesto" }, { status: 403 });
  }
  const body = await ctx.request.json();
  return Response.json(await createProduct(body), { status: 201 });
};

// PUT /api/products/:id | /api/stores/:id | /api/customers/:id (admin)
export const PUT: APIRoute = async (ctx) => {
  const auth = getTokenFromCookie(readCookie(ctx.request));
  if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
  const path = ctx.url.pathname;

  if (path === "/api/profilo") {
    const body = await ctx.request.json();
    return Response.json(await updateProfile(auth.sub, body.nome ?? null, body.cognome ?? null, body.telefono ?? null, body.email ?? null));
  }

  if (path === "/api/profilo/password") {
    const body = await ctx.request.json();
    if (!body.currentPw || !body.newPw) return Response.json({ error: "Password richiesta" }, { status: 400 });
    const bcrypt = await import("bcryptjs");
    const ok = await bcrypt.compare(body.currentPw, (await prisma.user.findUnique({ where: { id: auth.sub } }))?.passwordHash ?? "");
    if (!ok) return Response.json({ error: "Password corrente non valida" }, { status: 401 });
    if (body.newPw !== body.confirm) return Response.json({ error: "Le password non corrispondono" }, { status: 400 });
    const hash = await bcrypt.hash(body.newPw, 10);
    return Response.json(await prisma.user.update({ where: { id: auth.sub }, data: { passwordHash: hash } }), { status: 201 });
  }

  // PUT /api/orders/:id — aggiungi prodotti a un ordine pending.
  if (path.startsWith("/api/orders/")) {
    const id = parseId(path, /^\/api\/orders\/(\d+)$/);
    if (!id) return Response.json({ error: "ID ordine mancante" }, { status: 400 });
    const body = await ctx.request.json();
    try { return Response.json(await prismaDto(updateOrder(id, auth.sub, body.items)), { status: 201 }); }
    catch (err) { return Response.json({ error: String(err) }, { status: 409 }); }
  }

  if (auth.role && !isAdmin(auth.role)) {
    return Response.json({ error: "Admin richiesto" }, { status: 403 });
  }

  if (path.startsWith("/api/stores/")) {
    if (auth.role !== "SUPERADMIN") {
      return Response.json({ error: "Solo super admin" }, { status: 403 });
    }
    const id = parseId(path, /^\/api\/stores\/(\d+)$/);
    if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
    const body = await ctx.request.json();
    return Response.json(await updateStore(id, body));
  }

  if (path.startsWith("/api/customers/")) {
    if (auth.role !== "SUPERADMIN") {
      return Response.json({ error: "Solo super admin" }, { status: 403 });
    }
    const id = parseId(path, /^\/api\/customers\/(\d+)$/);
    if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
    const body = await ctx.request.json();
    return Response.json(await updateCustomer(id, body));
  }

  if (path.startsWith("/api/users/")) {
    if (auth.role !== "SUPERADMIN") {
      return Response.json({ error: "Solo super admin" }, { status: 403 });
    }
    const id = parseId(path, /^\/api\/users\/(\d+)$/);
    if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
    const body = await ctx.request.json();
    return Response.json(await updateAdmin(id, body));
  }

  if (path.startsWith("/api/content/")) {
    const id = parseId(path, /^\/api\/content\/(\d+)$/);
    if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
    const body = await ctx.request.json();
    return Response.json(await updateContent(id, body));
  }

  const id = parseId(path, /^\/api\/products\/(\d+)$/);
  if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
  const body = await ctx.request.json();
  return Response.json(await updateProduct(id, body));
};

// DELETE /api/products/:id | /api/stores/:id | /api/customers/:id (admin)
export const DELETE: APIRoute = async (ctx) => {
  const auth = getTokenFromCookie(readCookie(ctx.request));
  if (!auth || !isAdmin(auth.role)) {
    return Response.json({ error: "Admin richiesto" }, { status: 403 });
  }
  const path = ctx.url.pathname;

  if (path.startsWith("/api/stores/")) {
    if (auth.role !== "SUPERADMIN") {
      return Response.json({ error: "Solo super admin" }, { status: 403 });
    }
    const id = parseId(path, /^\/api\/stores\/(\d+)$/);
    if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
    const store = await prisma.store.findUnique({ where: { id } });
    if (!store) return Response.json({ error: "Store non trovato" }, { status: 404 });
    // FK su Store.ecigId → salta se null.
    if (store.ecigId != null) {
      await prisma.storeInventory.deleteMany({ where: { ecigId: store.ecigId } });
      await prisma.product.updateMany({ where: { storeId: store.ecigId }, data: { storeId: null } });
    }
    await prisma.user.updateMany({ where: { storeId: store.id }, data: { storeId: null } });
    await prisma.storeHours.deleteMany({ where: { storeId: store.id } });
    await prisma.storeClosingDate.deleteMany({ where: { storeId: store.id } });
    await prisma.syncLog.deleteMany({ where: { storeId: store.id } });
    await prisma.store.delete({ where: { id: store.id } });
    return Response.json({ ok: true });
  }

  if (path.startsWith("/api/customers/")) {
    if (auth.role !== "SUPERADMIN") {
      return Response.json({ error: "Solo super admin" }, { status: 403 });
    }
    const id = parseId(path, /^\/api\/customers\/(\d+)$/);
    if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
    await deleteCustomer(id);
    return Response.json({ ok: true });
  }

  if (path.startsWith("/api/users/")) {
    if (auth.role !== "SUPERADMIN") {
      return Response.json({ error: "Solo super admin" }, { status: 403 });
    }
    const id = parseId(path, /^\/api\/users\/(\d+)$/);
    if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
    await deleteAdmin(id);
    return Response.json({ ok: true });
  }

  if (path.startsWith("/api/content/")) {
    const id = parseId(path, /^\/api\/content\/(\d+)$/);
    if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
    await deleteContent(id);
    return Response.json({ ok: true });
  }

  const id = parseId(path, /^\/api\/products\/(\d+)$/);
  if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
  await deleteProduct(id);
  return Response.json({ ok: true });
};
