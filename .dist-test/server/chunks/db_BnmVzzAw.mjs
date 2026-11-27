import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
// src/server/db.ts
var rawUrl = process.env.DATABASE_URL;
if (!rawUrl) throw new Error("DATABASE_URL non configurata (vedi .env.example)");
var url = new URL(rawUrl);
var adapter = new PrismaMariaDb({
	host: url.hostname,
	port: Number(url.port) || 3306,
	user: url.username,
	password: url.password,
	database: url.pathname.replace(/^\//, ""),
	connectionLimit: 5
});
var prisma = new PrismaClient({ adapter });
function prismaDto(obj) {
	try {
		return JSON.parse(JSON.stringify(obj, (_, v) => {
			if (v && typeof v === "object") {
				if (Object.keys(v).length >= 2 && "value" in v) {
					const type = v.__type;
					if ([
						"Decimal",
						"Float",
						"BigInt"
					].includes(type)) return String(v.value);
				}
			}
			return v;
		}));
	} catch {
		return JSON.parse(JSON.stringify(obj));
	}
}
/** Crea o aggiorna una categoria (id restituito). */
async function getOrCreateCategoryId(name) {
	const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
	await prisma.$executeRaw`INSERT INTO Category (name, slug) VALUES (${name}, ${slug}) ON DUPLICATE KEY UPDATE name = VALUES(name)`;
	return (await prisma.$queryRaw`SELECT id FROM Category WHERE slug = ${slug} LIMIT 1`)[0].id;
}
/** Crea o aggiorna un brand (id restituito). */
async function getOrCreateBrandId(name) {
	const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
	await prisma.$executeRaw`INSERT INTO Brand (name, slug) VALUES (${name}, ${slug}) ON DUPLICATE KEY UPDATE name = VALUES(name)`;
	return (await prisma.$queryRaw`SELECT id FROM Brand WHERE slug = ${slug} LIMIT 1`)[0].id;
}
/** Crea o aggiorna un supplier (id restituito). */
async function getOrCreateSupplierId(name) {
	const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-/]/g, "");
	await prisma.$executeRaw`INSERT INTO Supplier (name, slug) VALUES (${name}, ${slug}) ON DUPLICATE KEY UPDATE name = VALUES(name)`;
	return (await prisma.$queryRaw`SELECT id FROM Supplier WHERE slug = ${slug} LIMIT 1`)[0].id;
}
export { prismaDto as a, prisma as i, getOrCreateCategoryId as n, getOrCreateSupplierId as r, getOrCreateBrandId as t };
