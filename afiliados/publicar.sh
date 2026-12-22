#!/usr/bin/env bash
# Publica la página y las reglas. Uso, desde Google Cloud Shell: bash publicar.sh
set -euo pipefail
cd "$(dirname "$0")"
proyecto=afiliados-parche-contable
# Firebase Hosting necesita una aplicación web registrada para entregar la configuración.
aplicaciones=$(firebase apps:list WEB --project "$proyecto" --json)
if ! grep -q '"appId"' <<<"$aplicaciones"; then
  firebase apps:create WEB "Zona de afiliados" --project "$proyecto"
fi
firebase deploy --only firestore,hosting --project "$proyecto"
