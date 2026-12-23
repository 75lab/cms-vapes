// Servizi condivisi per il profilo: usati da /profilo (frontend, clienti USER)
// e da /admin/profilo (backend, ADMIN/SUPERADMIN). Una sola implementazione
// per salvataggio dati e cambio password, così i due profili restano allineati.

import bcrypt from "bcryptjs";
import { prisma } from "../db.ts";

export interface ProfileDataInput {
  nome?: string | null;
  cognome?: string | null;
  telefono?: string | null;
  email?: string | null;
  fidelityCard?: string | null;
}

// Salva i dati personali (nome/cognome/telefono/email/fidelityCard).
// La FidelityCard è il codice di login: se il valore impostato è già in uso
// da un altro account ritorna ok: false con cardTaken: true. La FidelityCard
// vuota = nessuna modifica (il codice di login non si azzera mai).
export async function saveProfileData(userId: number, data: ProfileDataInput): Promise<{ ok: boolean; cardTaken?: boolean }> {
  const card = data.fidelityCard?.trim() ?? "";
  let newCard: string | undefined;
  if (card !== "") {
    const current = await prisma.user.findUnique({ where: { id: userId }, select: { fidelityCard: true } });
    if (current?.fidelityCard !== card) {
      const taken = await prisma.user.findFirst({
        where: { fidelityCard: card, id: { not: userId } },
        select: { id: true },
      });
      if (taken) return { ok: false, cardTaken: true };
      newCard = card;
    }
  }
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        nome: data.nome ?? null,
        cognome: data.cognome ?? null,
        telefono: data.telefono ?? null,
        email: data.email ?? undefined,
        fidelityCard: newCard,
      },
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

// Cambia password: richiede la password attuale; la nuova deve avere almeno
// 6 caratteri e coincidere con la conferma.
export async function changePassword(
  userId: number,
  currentPw: string,
  newPw: string,
  confirmPw: string,
): Promise<{ ok: boolean }> {
  if (!currentPw || newPw !== confirmPw || newPw.length < 6) return { ok: false };

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user) return { ok: false };

  const ok = await bcrypt.compare(currentPw, user.passwordHash);
  if (!ok) return { ok: false };

  const hash = await bcrypt.hash(newPw, 10);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: hash } });
  return { ok: true };
}