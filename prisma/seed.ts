// Carica .env PRIMA di importare db.ts (che fa il check su DATABASE_URL).
const fs = await import("node:fs");
const envPath = new URL("../.env", import.meta.url).href.replace(/^file:\/\//, "");
try {
  const contents = fs.readFileSync(envPath, "utf8");
  for (const line of contents.split("\n")) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
} catch {
  // .env non presente: ignora.
}

const { prisma } = await import("../src/server/db.ts");
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function main() {
  // Store demo: "Negazione Centrale" (Milano). Gli admin single vi sono assegnati.
  const store = await prisma.store.upsert({
    where: { slug: "negazione-centrale" },
    update: {},
    create: { name: "Negazione Centrale", slug: "negazione-centrale", city: "Milano" },
  });

  // Super admin del proprietario: vede tutto (store, utenti, prodotti) di ogni
  // punto di vendita. Password provvisoria — cambiarla subito dopo il primo accesso.
  const superHash = await bcrypt.hash("dacambiare", 10);
  await prisma.user.upsert({
    where: { email: "g.nunziatini@gmail.com" },
    update: {},
    create: {
      email: "g.nunziatini@gmail.com", passwordHash: superHash, role: "SUPERADMIN",
      status: "APPROVED", approvedAt: new Date(),
      nome: "Giuseppe", cognome: "Nunziatini", telefono: "3284521508", fidelityCard: "80001993",
    },
  });

  // Admin di default (email: admin@cms-vape.local / password: admin123) -> assegnato allo store demo.
  const adminHash = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@cms-vape.local" },
    update: { storeId: store.id },
    create: { email: "admin@cms-vape.local", passwordHash: adminHash, role: "ADMIN", storeId: store.id },
  });

  const userHash = await bcrypt.hash("user123", 10);
  await prisma.user.upsert({
    where: { email: "user@cms-vape.local" },
    update: {},
    create: { email: "user@cms-vape.local", passwordHash: userHash, role: "USER" },
  });

  const [electronics, vapori] = await prisma.category.findMany({
    where: { name: { in: ["Elettronica", "Vaporizatori"] } },
  });

  const catElectronics = electronics ?? await prisma.category.create({ data: { name: "Elettronica", slug: "elettronica" } });
  const catVapori = vapori ?? await prisma.category.create({ data: { name: "Vaporizatori", slug: "vaporizatori" } });

  const seedProducts = [
    { name: "Vaporizzatore Portatile", description: "Compatto e ricaricabile", price: 4999, stock: 25, categoryId: catElectronics.id, imageUrl: "" },
    { name: "Stazione Desktop", description: "Alta prestazione", price: 8999, stock: 10, categoryId: catElectronics.id, imageUrl: "" },
    { name: "Vaporizzatore a Erba", description: "Per uso professionale", price: 12990, stock: 5, categoryId: catVapori.id, imageUrl: "" },
  ];

  // Salva il prezzo reale (Decimal 10,2): 4999 -> 4999.00
  const toPrice = (n: number) => Prisma.Decimal(n);

  for (const p of seedProducts) {
    const existing = await prisma.product.findFirst({ where: { name: p.name } });
    if (existing) {
      await prisma.product.update({ where: { id: existing.id }, data: { price: toPrice(p.price), storeId: store.id } });
    } else {
      await prisma.product.create({ data: { ...p, price: toPrice(p.price), storeId: store.id } });
    }
  }

  console.log(`Seed completato: 1 super admin, 2 admin/clienti, 2 categorie, 3 prodotti, 1 store (${store.name}).`);
}

await main();
await prisma.$disconnect();
