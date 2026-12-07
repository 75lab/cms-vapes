import type { ContentType, Prisma } from "@prisma/client";
import { prisma } from "../db.ts";

// ---------------------------------------------------------------------------
// Validazione blocchi page builder — whitelist server-side.
// Il client (editor) non è mai fidato: qui si valida shape e tipo di ogni blocco.
// ---------------------------------------------------------------------------

export interface Block { type: string; props?: Record<string, unknown> }

type Validator = (props: Record<string, unknown>) => boolean;

const isStr = (v: unknown): v is string => typeof v === "string";
const isOptStr = (v: unknown) => v === undefined || v === null || isStr(v);
const isBool = (v: unknown) => typeof v === "boolean";

// Whitelist dei tipi di blocco ammessi + validazione delle props obbligatorie.
const BLOCK_VALIDATORS: Record<string, Validator> = {
  hero:    (p) => isStr(p.title),
  text:    (p) => isOptStr(p.heading) && isStr(p.body),
  image:   (p) => isStr(p.src) && isOptStr(p.alt) && (p.size === undefined || p.size === "full" || p.size === "half"),
  grid:    (p) => Array.isArray(p.items) && (p.gridType === undefined || p.gridType === "card" || p.gridType === "list"),
  columns: (p) => Array.isArray(p.items) && (p.cols === undefined || Number(p.cols) >= 2),
  cta:     (p) => isStr(p.text) && isStr(p.url) && (p.variant === undefined || p.variant === "primary" || p.variant === "secondary"),
  divider: () => true,
  slider: (p) => Array.isArray(p.slides) && p.slides.every((s) => s && typeof s === "object" && isStr((s as Record<string, unknown>).title)) && (p.interval === undefined || Number(p.interval) > 0),
};

// Contenitori che accettano blocchi annidati nelle voci (lo slider no).
const NESTABLE_CONTAINERS = new Set(["grid", "columns"]);
// Livello massimo di annidamento: blocco principale = livello 1, max 3.
export const MAX_BLOCK_DEPTH = 3;

/** Valida ricorsivamente i blocchi annidati nelle voci di un contenitore. */
function validateNested(containerType: string, props: Record<string, unknown>, depth: number, errors: string[], path: string): void {
  if (!NESTABLE_CONTAINERS.has(containerType)) return;
  const items = (props.items ?? []) as unknown[];
  items.forEach((item, j) => {
    if (!item || typeof item !== "object") return;
    const nested = (item as Record<string, unknown>).blocks;
    if (nested === undefined) return; // voce legacy: title/body, nessun blocco
    if (!Array.isArray(nested)) { errors.push(`${path}: items[${j}].blocks deve essere un array`); return; }
    validateBlockList(nested, depth + 1, `${path} > items[${j}]`, errors);
  });
}

/** Valida una lista di blocchi a un dato livello di annidamento (ricorsivo). */
function validateBlockList(blocks: unknown[], depth: number, path: string, errors: string[]): void {
  if (depth > MAX_BLOCK_DEPTH) { errors.push(`${path}: superati i ${MAX_BLOCK_DEPTH} livelli di annidamento`); return; }
  blocks.forEach((b, i) => {
    const p = `${path} > blocco ${i}`;
    if (!b || typeof b !== "object" || !isStr((b as Block).type)) { errors.push(`${p}: type mancante`); return; }
    const type = (b as Block).type;
    const validator = BLOCK_VALIDATORS[type];
    if (!validator) { errors.push(`${p}: tipo sconosciuto "${type}"`); return; }
    const props = ((b as Block).props ?? {}) as Record<string, unknown>;
    if (typeof props !== "object" || props === null) { errors.push(`${p}: props non valide`); return; }
    if (!validator(props)) { errors.push(`${p} (${type}): props mancanti o non valide`); return; }
    validateNested(type, props, depth, errors, p);
  });
}

export const BLOCK_TYPES = Object.keys(BLOCK_VALIDATORS);

/** Valida un array di blocchi (annidamento max MAX_BLOCK_DEPTH livelli). Ritorna la lista degli errori (vuota se valido). */
export function validateBlocks(blocks: unknown): string[] {
  if (!Array.isArray(blocks)) return ["content deve essere un array di blocchi"];
  const errors: string[] = [];
  validateBlockList(blocks, 1, "blocco", errors);
  return errors;
}

// ---------------------------------------------------------------------------

interface CreateContentInput {
  title: string;
  slug?: string;
  body?: string;
  content?: unknown;   // array di blocchi (già validati con validateBlocks)
  published?: boolean;
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function listContent(filter: { type?: ContentType; published?: boolean }) {
  const where: Record<string, unknown> = {};
  if (filter.type !== undefined) where.type = filter.type;
  if (filter.published !== undefined && typeof filter.published === "boolean") {
    where.published = filter.published;
  }

  return await prisma.content.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      type: true,
      published: true,
      content: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getContent(id: number) {
  return await prisma.content.findUnique({ where: { id } });
}

export async function createContent(
  authorId: number,
  input: CreateContentInput & { type?: ContentType },
) {
  const slug = input.slug || generateSlug(input.title);

  return await prisma.content.create({
    data: {
      authorId,
      type: input.type ?? "ARTICLE",
      title: input.title,
      slug,
      body: input.body ?? null,
      content: (input.content as Prisma.InputJsonValue) ?? undefined,
      published: input.published ?? false,
    },
  });
}

export async function updateContent(
  id: number,
  input: CreateContentInput & { type?: ContentType },
) {
  const existing = await prisma.content.findUnique({ where: { id } });
  if (!existing) return null;

  const slug = input.slug || generateSlug(input.title);

  // Check if another entry has the same slug (excluding this one)
  const conflict = await prisma.content.findFirst({
    where: { slug, id: { not: id } },
  });
  if (conflict) return null; // slug conflict

  return await prisma.content.update({
    where: { id },
    data: {
      title: input.title,
      slug,
      body: input.body ?? null,
      content: (input.content as Prisma.InputJsonValue) ?? undefined,
      published: input.published ?? false,
      type: input.type ?? existing.type,
    },
  });
}

export async function deleteContent(id: number) {
  await prisma.content.delete({ where: { id } });
}
