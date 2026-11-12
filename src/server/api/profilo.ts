import { prisma } from "../db.ts";

export async function getProfile(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { nome: true, cognome: true, telefono: true, email: true },
  });
  if (!user) throw new Error("Utente non trovato");
  return { nome: user.nome, cognome: user.cognome, telefono: user.telefono };
}

export async function updateProfile(userId: number, nome?: string | null, cognome?: string | null, telefono?: string | null) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { nome, cognome, telefono },
  });
  return { nome: updated.nome, cognome: updated.cognome, telefono: updated.telefono };
}
