import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Risolta al caricamento del config: su ACLClouds la DATABASE_URL non esiste
    // durante il build (la base dedicata arriva dopo) e su SiteGround potrebbe
    // mancare durante npm install. prisma generate non la usa (generazione
    // offline); migrate/db push usano comunque .env / process.env.
    url: process.env.DATABASE_URL ?? "mysql://localhost:3306/prisma_placeholder",
  },
});
