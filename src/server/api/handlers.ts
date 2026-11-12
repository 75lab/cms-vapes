import type { APIRoute } from "astro";
import { listProducts, getProduct, createProduct, updateProduct, deleteProduct } from "./products.ts";
import { createOrder, listOrders } from "./orders.ts";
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
    return Response.json({ orders: await listOrders(auth.sub) });
  }

  if (path === "/api/stores") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || !isAdmin(auth.role)) {
      return Response.json({ error: "Admin richiesto" }, { status: 403 });
    }
    return Response.json({ stores: await listStores() });
  }

  if (path === "/api/customers") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth || !isAdmin(auth.role)) {
      return Response.json({ error: "Admin richiesto" }, { status: 403 });
    }
    return Response.json({ customers: await listCustomers(auth) });
  }

  if (path === "/api/profilo") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
    return Response.json(await getProfile(auth.sub));
  }

  const id = parseId(path, /^\/api\/products\/(\d+)$/, /^\/api\/stores\/(\d+)$/, /^\/api\/customers\/(\d+)$/);
  if (id) {
    const product = await getProduct(id);
    if (!product) return Response.json({ error: "Non trovato" }, { status: 404 });
    return Response.json(product);
  }

  const { searchParams } = ctx.url;
  return Response.json(
    await listProducts({
      page: Number(searchParams.get("page") ?? 1),
      limit: Number(searchParams.get("limit") ?? 12),
      categoryId: searchParams.get("categoryId") ? Number(searchParams.get("categoryId")) : undefined,
    }),
  );
};

// POST /api/products | /api/orders | /api/stores | /api/customers
export const POST: APIRoute = async (ctx) => {
  const path = ctx.url.pathname;

  if (path === "/api/orders") {
    const auth = getTokenFromCookie(readCookie(ctx.request));
    if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
    const body = await ctx.request.json();
    return Response.json(await createOrder(auth.sub, body.items), { status: 201 });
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
    await deleteStore(id);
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

  const id = parseId(path, /^\/api\/products\/(\d+)$/);
  if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
  await deleteProduct(id);
  return Response.json({ ok: true });
};
