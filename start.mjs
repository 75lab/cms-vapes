// Entry di produzione: `node start.mjs` dalla radice dell'app (SiteGround,
// ACLClouds o simili). Carica le variabili da .env (se presenti) e avvia il
// server Astro compilato. Ascolta su 0.0.0.0 (HOST) e process.env.PORT
// (default 8080), così il proxy dell'hosting si connette senza problemi di
// IPv4/IPv6.
process.env.HOST ??= "0.0.0.0";
import "dotenv/config";

// --- Guardie di crash + log su file -------------------------------------
// In produzione stdout/stderr non è visibile dal pannello e il processo non
// viene riavviato se muore: un errore non gestito e il sito resta giù in
// silenzio. Qui gli errori vengono scritti in logs/app-error.log accanto a
// questo file e il processo NON viene abortito sulle rejection/eccezioni
// asincrone.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const logFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "logs", "app-error.log");

function writeLog(tag, err) {
  const line = `${new Date().toISOString()} [${tag}] ${err?.stack ?? err?.message ?? String(err)}\n`;
  try {
    fs.mkdirSync(path.dirname(logFile), { recursive: true });
    fs.appendFileSync(logFile, line);
  } catch {
    // Il log non deve mai essere la causa della morte del processo.
  }
}

process.on("unhandledRejection", (reason) => {
  writeLog("UNHANDLED_REJECTION", reason);
  console.error("[unhandledRejection]", reason);
});
process.on("uncaughtException", (err) => {
  writeLog("UNCAUGHT_EXCEPTION", err);
  console.error("[uncaughtException]", err);
});

writeLog("START", `pid=${process.pid} node=${process.version} cwd=${process.cwd()}`);

// --- Prisma: il client generato DEVE esistere ----------------------------
// `prisma generate` produce l'artefatto che @prisma/client richiede a runtime
// ("Cannot find module '.prisma/client/default'" se manca). Su alcuni pannelli
// (store pnpm) lo script postinstall del progetto NON viene eseguito, quindi
// qui si verifica l'artefatto in un processo FIGLIO — così un eventuale
// import fallito non lascia lo stato dei moduli nel processo principale — e,
// se manca, si lancia `prisma generate` una sola volta, prima di importare
// l'app. sui pacchetti già generati il check costa ~50ms e non fa nulla.
function prismaClientReady() {
  try {
    execFileSync(process.execPath, ["-e", "require('@prisma/client')"], {
      cwd: process.cwd(),
      stdio: "pipe",
      timeout: 60_000,
    });
    return true;
  } catch (err) {
    const msg = String(err?.stderr ?? err);
    if (msg.includes(".prisma")) return false; // client non generato: riparerò
    throw err; // altro problema (dipendenza mancante): fallire subito, con chiarezza
  }
}

function generatePrismaClient() {
  const bins = [
    path.join("node_modules", ".bin", "prisma"),
    path.join("node_modules", "prisma", "build", "index.js"),
  ];
  for (const bin of bins) {
    if (!fs.existsSync(bin)) continue;
    console.log("[start] Prisma client non generato: eseguo `prisma generate`...");
    writeLog("PRISMA_GENERATE", new Error(`bin=${bin} cwd=${process.cwd()}`));
    execFileSync(process.execPath, [bin, "generate"], {
      cwd: process.cwd(),
      stdio: "inherit",
      timeout: 300_000,
    });
    return;
  }
  throw new Error("prisma CLI non trovato in node_modules: impossibile generare il client");
}

if (!prismaClientReady()) {
  generatePrismaClient();
  if (!prismaClientReady()) {
    const fatal = new Error("prisma generate eseguito ma il client Prisma non risulta generato");
    writeLog("PRISMA_FATAL", fatal);
    throw fatal;
  }
  console.log("[start] Prisma client generato al primo avvio.");
}

// In standalone mode the entry auto-starts on import: disable it so that
// startServer() below is the only listen (otherwise EADDRINUSE).
process.env.ASTRO_NODE_AUTOSTART = "disabled";
const { startServer } = await import("./dist/server/entry.mjs");
startServer();