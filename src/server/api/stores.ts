// Servizi gestione Store / clienti — chiamati dalle pagine di admin.
// RBAC: SUPERADMIN vede tutto (store, utenti, prodotti di ogni punto di vendita);
// un admin single vede solo clienti e prodotti del proprio store.

import { prisma } from "../db.ts";
import pkg from "@prisma/client";
const { Prisma } = pkg;
import type { CustomerStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import type { AuthPayload } from "../auth.ts";

// Tipo di scoping per store.
export type StoreScope = { all: true } | { all: false; storeId?: number | null };

// Super admin: {} (nessun filtro). Admin single: { storeId }.
export function scopeFor(auth: AuthPayload): StoreScope {
  return auth.role === "SUPERADMIN" ? { all: true } : { all: false, storeId: auth.storeId ?? null };
}

// where Prisma per i prodotti (filtri per store se non super admin).
export function productWhere(auth: AuthPayload) {
  const s = scopeFor(auth);
  return s.all ? {} : { storeId: s.storeId ?? -1 };
}

// where Prisma per i clienti (utenti role USER).
export function customerWhere(auth: AuthPayload) {
  const s = scopeFor(auth);
  return s.all ? {} : { storeId: s.storeId ?? -1 };
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface StoreInput {
  name: string;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  cap?: string | null;
  ecigProvincia?: string | null;
  ecigPartitaIva: string | null;
  ecigCodiceFiscale: string | null;
  // Pagina (Content) associata allo store: home page del cliente dopo il login.
  homepageContentId?: number | null;
}

// --- Store (solo SUPERADMIN) ---

export async function listStores() {
  return prisma.store.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true, users: true } } },
  });
}

export async function createStore(input: StoreInput) {
  const name = input.name.trim();
  const slug = slugify(name);

  // ecigId è obbligatorio @unique: genera un valore >= 1 (0 = StoreInventory dummy).
  const rows = await prisma.$queryRaw`SELECT COALESCE(MAX(\`ecigId\`), 0) AS \`maxId\` FROM \`Store\``;

  return prisma.store.create({
    data: {
      name, slug, city: input.city?.trim() || null,
      phone: input.phone?.trim() || null, email: input.email?.trim() || null,
      address: input.address?.trim() || null, cap: input.cap?.trim() || null,
      ecigId: (Number(rows[0].maxId) ?? 0) + 1, // valore univoco >= 1
      ecigProvincia: input.ecigProvincia?.trim() || null,
      ecigPartitaIva: input.ecigPartitaIva?.trim() || null,
      ecigCodiceFiscale: input.ecigCodiceFiscale?.trim() || null,
      homepageContentId: input.homepageContentId ?? null,
    },
  });
}

export async function updateStore(id: number, input: StoreInput) {
  const name = input.name.trim();
  return prisma.store.update({
    where: { id },
    data: {
      name, slug: slugify(name), city: input.city?.trim() || null,
      phone: input.phone?.trim() || null, email: input.email?.trim() || null,
      address: input.address?.trim() || null, cap: input.cap?.trim() || null,
      ecigProvincia: input.ecigProvincia?.trim() || null,
      ecigPartitaIva: input.ecigPartitaIva?.trim() || null,
      ecigCodiceFiscale: input.ecigCodiceFiscale?.trim() || null,
      homepageContentId: input.homepageContentId ?? null,
    },
  });
}

export async function deleteStore(id: number) {
  // Le FK sono ON DELETE SET NULL: utenti/prodotti perdono lo store, non cadono.
  return prisma.store.delete({ where: { id } });
}

// --- Clienti (utenti role USER) ---

export async function listCustomers(auth: AuthPayload) {
  return prisma.user.findMany({
    where: { role: "USER", ...customerWhere(auth) },
    orderBy: { createdAt: "desc" },
    include: { store: true },
  });
}

export async function createCustomer(input: {
  email: string;
  password: string;
  storeId?: number | null;
  nome?: string | null;
  cognome?: string | null;
  telefono?: string | null;
  fidelityCard?: string | null;
  status?: CustomerStatus;
}) {
  const hash = await bcrypt.hash(input.password, 10);
  return prisma.user.create({
    data: {
      email: input.email.trim(),
      passwordHash: hash,
      role: "USER",
      storeId: input.storeId,
      nome: input.nome?.trim() || null,
      cognome: input.cognome?.trim() || null,
      telefono: input.telefono?.trim() || null,
      fidelityCard: input.fidelityCard?.trim() || null,
      status: input.status ?? "PENDING",
    } as Prisma.UserUncheckedCreateInput,
  });
}

export async function updateCustomer(
  id: number,
  input: {
    email?: string;
    passwordHash?: string;
    storeId?: number | null;
    nome?: string | null;
    cognome?: string | null;
    telefono?: string | null;
    fidelityCard?: string | null;
    status?: CustomerStatus;
  },
) {
  return prisma.user.update({
    where: { id },
    data: {
      email: input.email?.trim(),
      passwordHash: input.passwordHash,
      storeId: input.storeId,
      nome: input.nome?.trim() || null,
      cognome: input.cognome?.trim() || null,
      telefono: input.telefono?.trim() || null,
      fidelityCard: input.fidelityCard?.trim() || null,
      status: input.status,
    } as Prisma.UserUncheckedUpdateInput,
  });
}

export async function deleteCustomer(id: number) {
  return prisma.user.delete({ where: { id } });
}

// --- Amministratori (utenti role ADMIN / SUPERADMIN) — solo SUPERADMIN ---

// where Prisma per gli amministratori. Super admin: {} (tutto). Admin single: { storeId }.
export function userWhere(auth: AuthPayload) {
  const s = scopeFor(auth);
  return s.all ? {} : { storeId: s.storeId ?? -1 };
}

// Lista tutti gli amministratori (ADMIN e SUPERADMIN).
export async function listUsers(auth: AuthPayload) {
  return prisma.user.findMany({
    where: { role: { in: ["ADMIN", "SUPERADMIN"] }, ...userWhere(auth) },
    orderBy: { id: "asc" },
    include: { store: true },
  });
}

// Crea un nuovo amministratore (ADMIN o SUPERADMIN).
export async function createUser(input: {
  email: string;
  password: string;
  role: "ADMIN" | "SUPERADMIN";
  storeId?: number | null;
  fidelityCard?: string | null;
  nome?: string | null;
  cognome?: string | null;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email.trim() } });
  if (existing) throw new Error("Email già registrata");
  const hash = await bcrypt.hash(input.password, 10);
  return prisma.user.create({
    data: {
      email: input.email.trim(),
      passwordHash: hash,
      role: input.role,
      storeId: input.storeId,
      fidelityCard: input.fidelityCard || null,
      nome: input.nome?.trim() || null,
      cognome: input.cognome?.trim() || null,
    },
  });
}

// Modifica un amministratore (email / role / storeId / fidelityCard / passwordHash / nome / cognome).
// FidelityCard assente o vuota = nessuna modifica (è il codice di login).
// passwordHash assente = password invariata (chi la cambia è l'admin dalla pagina).
// nome/cognome: assente = invariati (update API parziale), vuota = cancellati (form pagina).
export async function updateAdmin(
  id: number,
  input: { email?: string; passwordHash?: string; role?: "ADMIN" | "SUPERADMIN"; storeId?: number | null; fidelityCard?: string; nome?: string | null; cognome?: string | null },
) {
  return prisma.user.update({
    where: { id },
    data: {
      email: input.email?.trim(),
      passwordHash: input.passwordHash,
      role: input.role,
      storeId: input.storeId,
      fidelityCard: input.fidelityCard || undefined,
      nome: typeof input.nome === "string" ? input.nome.trim() || null : undefined,
      cognome: typeof input.cognome === "string" ? input.cognome.trim() || null : undefined,
    },
  });
}

// Elimina un amministratore.
export async function deleteAdmin(id: number) {
  return prisma.user.delete({ where: { id } });
}
