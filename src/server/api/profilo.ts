import { prisma } from "../db.ts";

export async function getProfile(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { nome: true, cognome: true, telefono: true, fidelityCard: true },
  });
  if (!user) throw new Error("Utente non trovato");
  return { nome: user.nome, cognome: user.cognome, telefono: user.telefono, fidelityCard: user.fidelityCard };
}

export async function updateProfile(userId: number, nome?: string | null, cognome?: string | null, telefono?: string | null, email?: string | null) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { nome, cognome, telefono, email },
  });
  return { nome: updated.nome, cognome: updated.cognome, telefono: updated.telefono };
}

export async function updatePassword(userId: number, currentPw: string, newPw: string) {
  const bcrypt = await import("bcryptjs");
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("Utente non trovato");

  const ok = await bcrypt.compare(currentPw, user.passwordHash);
  if (!ok) throw new Error("Password corrente non valida");

  const hash = await bcrypt.hash(newPw, 10);
  return prisma.user.update({ where: { id: userId }, data: { passwordHash: hash } });
}

export async function getStatus(userId: number) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
  return user?.status;
}
