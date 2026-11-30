#!/usr/bin/env bash
# .ddev/stop-local.sh
# Uccide (solo se attivi) il dev server Astro su :4321 e il proxy HTTPS su :8443.
# Idempotente: se nulla è in ascolto non fa nulla. Lanciato da 'ddev stop' tramite
# hooks.pre-stop.exec-host (vedi .ddev/config.yaml).
#
# Uso normale: non va eseguito a mano. Serve solo come hook di ddev stop.

set -u

PORTS="4321 8443"
killed=0

# Restituisce i PID dei processi in LISTEN su una port (IPv4 e IPv6).
pids_on_port() {
  lsof -tiTCP:"$1" -sTCP:LISTEN 2>/dev/null
}

for port in $PORTS; do
  pids=$(pids_on_port "$port")
  if [ -n "$pids" ]; then
    echo "[stop-local] spegni processi su :${port} -> ${pids}"
    kill -TERM $pids 2>/dev/null
    killed=1
  fi
done

if [ "$killed" = "1" ]; then
  # Attendi che chiudano; forza con KILL ciò che resta.
  for _ in 1 2 3 4 5 6 7 8; do
    still=$(pids_on_port 4321; pids_on_port 8443)
    [ -z "$still" ] && break
    sleep 1
  done
  still=$(pids_on_port 4321; pids_on_port 8443)
  if [ -n "$still" ]; then
    echo "[stop-local] forza chiusura :${still}"
    kill -KILL $still 2>/dev/null
  fi
  echo "[stop-local] servizi node locali spenti."
else
  echo "[stop-local] nessun servizio locale (:4321/:8443) da spegnere."
fi
