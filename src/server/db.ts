import pkg from "@prisma/client";
const { PrismaClient } = pkg;
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
const rawUrl = process.env.DATABASE_URL;
if (!rawUrl) {
  throw new Error("DATABASE_URL non configurata (vedi .env.example)");
}

const url = new URL(rawUrl);
const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port) || 3306,
  user: url.username,
  password: url.password,
  database: url.pathname.replace(/^\//, ""),
  connectionLimit: 5,
  // MySQL 8.4 usa caching_sha2_password: quando la cache password lato server
  // è vuota (manutenzione dell'hosting, FLUSH PRIVILEGES, cambio password)
  // l'autenticazione completa ha bisogno della chiave RSA pubblica del server.
  // Senza questa opzione il driver lanza ER_CANNOT_RETRIEVE_RSA_KEY e NUOVE
  // connessioni non vengono più create: dopo un periodo di inattività il pool
  // ricicla le connessioni e il sito va giù fino al riavvio (osservato
  // 30/12/2026: outage dalle ~02:00, il pool si riprendeva solo col cache
  // calda). Con l'opzione la chiave viene richiesta al server durante
  // l'handshake e la connessione funziona a qualunque stato della cache.
  allowPublicKeyRetrieval: true,
  // MySQL di SiteGround ha wait_timeout=60s: una connessione idle viene chiusa
  // lato server e il pool la usa ancora → query appesa → 500/502 sulle write.
  // idleTimeout < wait_timeout: il pool rilascia da solo le connessioni idle.
  // minDelayValidation=0: ping di validazione a ogni checkout (rete di sicurezza).
  idleTimeout: 30,
  minDelayValidation: 0,
  // Backstop contro le connessioni morte "in black hole": se il proxy dell'hosting
  // tronca una connessione in uso senza RST, la read resta appesa per sempre
  // (socketTimeout default = 0) → il pool si svuota → ogni richiesta attende
  // acquireTimeout (10s) → 500 a raffica e il processo muore senza riavvio.
  // Con un timeout esplicito la query muore, la connessione viene scartata e
  // il pool si riprende da solo.
  socketTimeout: 30000,
  // Keepalive TCP sulle connessioni idle: rileva i socket morti anche quando
  // il ping di validazione non basta (non resetta il wait_timeout del server).
  keepAliveDelay: 30000,
});

export const prisma = new PrismaClient({ adapter });

// Watchdog di health: una SELECT 1 ogni 30s fa due cose.
// (1) Tiene calda una connessione così il wait_timeout del server non la chiude.
// (2) Le connessioni "black-holed" (il proxy dell'hosting può troncarle senza
//     RST — capitato 28/12 e 29/12, outage di 8-15 min) vengono scoperte e
//     scartate in background quando socketTimeout le uccide, invece di aspetta-
//     re la prima richiesta utente — che allora resta appesa per acquireTimeout.
// Il catch vuoto: un tick fallito NON deve mai crashare il processo.
setInterval(() => {
  prisma.$queryRaw`SELECT 1`.catch(() => {});
  // .unref(): il watchdog non deve tenere vivo il processo da solo (script, test,
  // CLI) — finché il server è attivo il timer scatta comunque.
}, 30000).unref();

// Helper: serializza Prisma Decimal/Float/BigInt per JSON.stringify.
export function prismaDto<T>(obj: T): T {
  try {
    return JSON.parse(
      JSON.stringify(obj, (_, v) => {
        if (v && typeof v === "object") {
          const keys = Object.keys(v);
          if (keys.length >= 2 && "value" in v) {
            // Prisma Decimal/Float/BigInt: object con __type + value.
            const type = (v as any).__type;
            if (["Decimal", "Float", "BigInt"].includes(type)) return String((v as any).value);
          }
        }
        return v;
      }),
    ) as T;
  } catch {
    // Se fallisce lo serializza comunque (senza Decimals) per non bloccare la risposta.
    return JSON.parse(JSON.stringify(obj)) as T;
  }
}

// ---------------------------------------------------------------------------
// Helper per Category/Brand/Supplier (Prisma 7 adapter non espone .upset
// su queste tabelle in alcuni contesti build). Esportiamo come funzioni.
// ---------------------------------------------------------------------------

/** Crea o aggiorna una categoria (id restituito). */
export async function getOrCreateCategoryId(name: string): Promise<number> {
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
  await prisma.$executeRaw`INSERT INTO Category (name, slug) VALUES (${name}, ${slug}) ON DUPLICATE KEY UPDATE name = VALUES(name)`;
  const rows = await prisma.$queryRaw`SELECT id FROM Category WHERE slug = ${slug} LIMIT 1`;
  return (rows as any[])[0].id;
}

/** Crea o aggiorna un brand (id restituito). */
export async function getOrCreateBrandId(name: string): Promise<number> {
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
  await prisma.$executeRaw`INSERT INTO Brand (name, slug) VALUES (${name}, ${slug}) ON DUPLICATE KEY UPDATE name = VALUES(name)`;
  const rows = await prisma.$queryRaw`SELECT id FROM Brand WHERE slug = ${slug} LIMIT 1`;
  return (rows as any[])[0].id;
}

/** Crea o aggiorna un supplier (id restituito). */
export async function getOrCreateSupplierId(name: string): Promise<number> {
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
  await prisma.$executeRaw`INSERT INTO Supplier (name, slug) VALUES (${name}, ${slug}) ON DUPLICATE KEY UPDATE name = VALUES(name)`;
  const rows = await prisma.$queryRaw`SELECT id FROM Supplier WHERE slug = ${slug} LIMIT 1`;
  return (rows as any[])[0].id;
}

/** RecuperaSupplierId da nome (solo lettura, per la dashboard). */
export async function getSupplierByName(name: string): Promise<number | null> {
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
  const rows = await prisma.$queryRaw`SELECT id FROM Supplier WHERE slug = ${slug} LIMIT 1`;
  return (rows as any[])[0]?.id ?? null;
}

/** Elimina un fornitore per ID (raw SQL, bypassa il client). */
export async function deleteSupplierById(id: number): Promise<number> {
  return await prisma.$executeRaw`DELETE FROM Supplier WHERE id = ${id}`;
}

/** Aggiorna un fornitore (raw SQL). */
export async function updateSupplierName(id: number, name: string): Promise<number> {
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
  return await prisma.$executeRaw`UPDATE Supplier SET name = ${name}, slug = ${slug} WHERE id = ${id}`;
}
