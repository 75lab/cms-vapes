
const { prisma } = await import("./src/server/db.ts");
const { generatePublicCode } = await import("./src/server/api/orders.ts");

const cols = await prisma.$queryRawUnsafe("SHOW COLUMNS FROM `Order` LIKE 'publicCode'");
if ((cols as unknown[]).length === 0) {
  await prisma.$executeRawUnsafe("ALTER TABLE `Order` ADD COLUMN publicCode VARCHAR(12) NULL UNIQUE");
  console.log("Colonna publicCode aggiunta.");
}

// Backfill idempotente: rigenera il codice (Luhn) solo dove manca.
const rows = await prisma.$queryRawUnsafe("SELECT id FROM `Order` WHERE publicCode IS NULL ORDER BY id");
console.log(`Ordini da populare: ${rows.length}`);
for (const r of rows as { id: number }[]) {
  for (let attempt = 0; attempt < 25; attempt++) {
    const code = generatePublicCode();
    const clash = await prisma.$queryRawUnsafe("SELECT COUNT(*) AS c FROM `Order` WHERE publicCode = ?", [code]);
    if (Number((clash as { c: bigint | number | string }[])[0].c) === 0) {
      await prisma.order.update({ where: { id: r.id }, data: { publicCode: code } });
      console.log(`Ordine ${r.id} → ${code}`);
      break;
    }
  }
}

const remaining = await prisma.$queryRawUnsafe("SELECT COUNT(*) AS c FROM `Order` WHERE publicCode IS NULL");
console.log(`Righe ancora senza publicCode: ${Number((remaining as { c: bigint | number }[])[0].c)}`);
process.exit(0);
