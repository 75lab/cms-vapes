// Entry di produzione per lo shared hosting (SiteGround): il gestore NodeJS
// lancia `node start.mjs` dalla radice di app_source. Carica le variabili da
// .env (se presenti) e avvia il server Astro compilato. Ascolta su 0.0.0.0
// (HOST) e process.env.PORT (default 8080), così il proxy dell'hosting si
// connette senza problemi di IPv4/IPv6.
process.env.HOST ??= "0.0.0.0";
import "dotenv/config";

// --- Guardie di crash + log su file -------------------------------------
// In produzione stdout/stderr non è visibile dal pannello e il processo non
// viene riavviato se muore: un errore non gestito e il sito resta giù in
// silenzio (accaduto il 23/12/2026, nessun log). Qui gli errori vengono
// scritti in logs/app-error.log accanto a questo file e il processo NON
// viene abortito sulle rejection/eccezioni asincrone (Node 22 di default
// esce dal processo su unhandledRejection).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

const { startServer } = await import("./dist/server/entry.mjs");
startServer();