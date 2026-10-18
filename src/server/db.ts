import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

// Prisma 7: il client si costruisce con un driver adapter.
// L'URL MySQL (mysql://user:pass@host:port/db) viene parsato.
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
});

export const prisma = new PrismaClient({ adapter });
