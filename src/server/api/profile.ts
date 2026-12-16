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
}

// Salva i dati personali (nome/cognome/telefono/email). L'email è @unique:
// se il valore inserito è già in uso la update fallisce → ok: false.
export async function saveProfileData(userId: number, data: ProfileDataInput): Promise<{ ok: boolean }> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        nome: data.nome ?? null,
        cognome: data.cognome ?? null,
        telefono: data.telefono ?? null,
        email: data.email ?? undefined,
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