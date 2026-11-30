#!/usr/bin/env bash
# .ddev/start-local.sh
# Avvia (solo se non già attivi) il dev server Astro su :4321 e il proxy HTTPS su :8443.
# Idempotente: non riavvia servizi già in ascolto. Lanciato da 'ddev start' tramite
# hooks.post-start.exec-host (vedi .ddev/config.yaml).
#
# NOTA: su macOS, ddev uccide i processi lanciati dai suoi hook al termine dello hook
# (cgroup del VM Docker). Il dev server lanciato qui parte, ma NON resta vivo dopo
# 'ddev start'. Per un'app pienamente attiva usa il comando unico ./up.sh. A mano,
# 'ddev start' avvia comunque dev server + proxy il possibile.
#
# Uso normale: non va eseguito a mano. Serve solo como hook di ddev start.

set -u

# Directory del project (due livelli sopra .ddev/).
PROJECT_DIR="$(cd "$(dirname "$0")/.." 2>/dev/null && pwd)"
cd "$PROJECT_DIR" || exit 1

PORT_DEV=4321
PORT_PROXY=8443
LOG_DEV="$PROJECT_DIR/.ddev/dev-server.log"
LOG_PROXY="$PROJECT_DIR/.ddev/proxy.log"

# Vero se la port è in ascolto su IPv4 o IPv6.
is_listening() {
  lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1
}

# --- Dev server Astro (4321) ---
if is_listening "$PORT_DEV"; then
  echo "[start-local] dev server già attivo su :${PORT_DEV}"
else
  echo "[start-local] avvio dev server Astro su :${PORT_DEV} (log: ${LOG_DEV})"
  # Detach nativo macOS: nohup (ignora SIGHUP) + sfondo + disown (tolto dalla table
  # dei processi della shell). Riparentato a init, RESTA VIVO anche dopo l'uscita
  # dello hook. (setsid non è installato su macOS.)
  nohup bash -c "cd '$PROJECT_DIR' && exec npm run dev" > "$LOG_DEV" 2>&1 &
  disown 2>/dev/null || true
fi

# --- Proxy HTTPS (8443) ---
if is_listening "$PORT_PROXY"; then
  echo "[start-local] proxy HTTPS già attivo su :${PORT_PROXY}"
else
  echo "[start-local] avvio proxy HTTPS su :${PORT_PROXY} (log: ${LOG_PROXY})"
  nohup bash -c "cd '$PROJECT_DIR' && exec node https-proxy.mjs" > "$LOG_PROXY" 2>&1 &
  disown 2>/dev/null || true
fi

# Attendi (max ~12s) che entrambe le porti alzi.
for _ in $(seq 1 12); do
  is_listening "$PORT_DEV" && is_listening "$PORT_PROXY" && break
  sleep 1
done

echo ""
echo "============================================================"
echo "   Sito disponibile:  https://localhost:${PORT_PROXY}"
echo "   architettura:    dev server :${PORT_DEV}  ->  proxy HTTPS :${PORT_PROXY}"
echo "   log:             ${LOG_DEV}"
echo "                   ${LOG_PROXY}"
echo "   (su macOS, per un'app attiva usa ./up.sh)"
echo "============================================================"
