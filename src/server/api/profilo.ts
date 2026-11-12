import { prisma } from "../db.ts";

export async function getProfile(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { nome: true, cognome: true, telefono: true, fidelityCard: true },
  });
  if (!user) throw new Error("Utente non trovato");
  return { nome: user.nome, cognome: user.cognome, telefono: user.telefono, fidelityCard: user.fidelityCard };
}

export async function updateProfile(userId: number, nome?: string | null, cognome?: string | null, telefono?: string | null, fidelityCard?: string | null) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { nome, cognome, telefono, fidelityCard },
  });
  return { nome: updated.nome, cognome: updated.cognome, telefono: updated.telefono, fidelityCard: updated.fidelityCard };
}

export async function getStatus(userId: number) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
  return user?.status;
}
