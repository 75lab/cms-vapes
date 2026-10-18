#!/usr/bin/env bash
# ./up.sh — avvia l'intero stack del project con un solo comando.
#
#   ddev start -> database MariaDB (container DDev, host:3306)
#                + dev server Astro (localhost:4321) e proxy HTTPS (localhost:8443)
#                avviati automaticamente dall'hook post-start di ddev.
#   -> stampa l'URL https://localhost:8443
#
# Da ora 'ddev start' fa già tutto (avvia anche l'app Node tramite l'hook
# post-start). ./up.sh è mantenuto solo come comandi esplicito equivalente.
# Per fermare tutto: 'ddev stop' (uccide automaticamente anche l'app Node).

set -e
cd "$(dirname "$0")" || exit 1

ddev start -y
