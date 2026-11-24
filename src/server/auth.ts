import { prisma } from "./db.ts";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export type Role = "USER" | "ADMIN" | "SUPERADMIN";

export interface AuthPayload {
  sub: number;
  email: string;
  role: Role;
  storeId?: number | null;
  nome?: string | null;
  cognome?: string | null;
}

export function signToken(user: AuthPayload): string {
  return jwt.sign(user, process.env.JWT_SECRET!, { expiresIn: "7d" });
}

export function verifyToken(token: string): AuthPayload | null {
  try {
    return jwt.verify(token, process.env.JWT_SECRET!) as unknown as AuthPayload;
  } catch {
    return null;
  }
}

export async function register(email: string, password: string, nome: string, cognome: string, telefono: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("Email già registrata");

  const passwordHash = await bcrypt.hash(password, 10);
  // status PENDING (in attesa di approvazione) per default.
  const user = await prisma.user.create({
    data: { email, passwordHash, role: "USER", nome, cognome, telefono, status: "PENDING" },
  });
  return { id: user.id, email: user.email, role: user.role, status: user.status };
}

export async function login(fidelityCard: string, password: string) {
  // AUTENTICAZIONE basata su codice fidelità + password (non sull'email).
  const user = await prisma.user.findFirst({ where: { fidelityCard } });
  if (!user) throw new Error("Credenziali non valide");

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new Error("Credenziali non valide");

  // UTENTE di tipo USER: accesso consentito SOLO se approvato.
  if (user.role === "USER" && user.status !== "APPROVED") {
    throw new Error(user.status === "REJECTED" ? "Account respinto" : "Iscrizione in attesa di approvazione");
  }

  const nome = user.nome || (user.email?.split("@")[0] || "").replace(/[^a-zA-Z]/g, " ").trim().replace(/\b\w/g, c => c.toUpperCase());
  const cognome = user.cognome || "";
  const payload: AuthPayload = { sub: user.id, email: user.email, role: user.role, storeId: user.storeId, nome, cognome };
  return signToken(payload);
}

// Helper per leggere il token dalla cookie.
export function getTokenFromCookie(cookieHeader: string | undefined): AuthPayload | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
  if (!match) return null;
  return verifyToken(match[1]);
}

// Vero per ruoli che accedono alle aree di amministrazione (ADMIN e SUPERADMIN).
export function isAdmin(role: string | undefined): boolean {
  return role === "ADMIN" || role === "SUPERADMIN";
}

// Vero se l'utente può gestire gli store (solo SUPERADMIN).
export function isSuperAdmin(role: string | undefined): boolean {
  return role === "SUPERADMIN";
}
