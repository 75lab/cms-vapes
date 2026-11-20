import type { ContentType } from "@prisma/client";
import { prisma } from "../db.ts";

interface CreateContentInput {
  title: string;
  slug?: string;
  body?: string;
  published?: boolean;
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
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
      published: input.published ?? false,
      type: input.type ?? existing.type,
    },
  });
}

export async function deleteContent(id: number) {
  await prisma.content.delete({ where: { id } });
}
