#!/usr/bin/env bash
#
# deploy-backend.sh — Deploy BLINDADO del backend de LoLô a coliving-production.up.railway.app
#
# Por qué existe: en esta cuenta de Railway hay proyectos DUPLICADOS y el `railway link`
# se va a la deriva; ya pasó que un build quedó en el servicio equivocado. Este script
# hace imposible repetir el error: apunta SIEMPRE al servicio correcto POR ID, espera el
# estado REAL del build (no asume éxito), y NO declara listo hasta comprobar en vivo que
# el dominio sirve la API NestJS (/health = 200).
#
# Uso:  bash scripts/deploy-backend.sh
set -euo pipefail

# --- Identidad FIJA del servicio backend (NO cambiar sin verificar en el dashboard) ---
BE_PROJECT="c79065c7-29a3-44c1-9850-3970c058ca7f"   # project "coliving"
BE_SERVICE="b8e5c92a-4ad0-4082-9fee-44eb6e8b0dc0"   # svc "coliving" (NestJS backend)
BE_ENV="9eb18a4c-c961-43f6-b4cf-542a19cadd42"        # production
DOMAIN="https://coliving-production.up.railway.app"

NODE="$HOME/.local/node-v20.20.2-darwin-arm64/bin/node"
RW="$HOME/.railway/bin/railway"
REPO="/Users/danielgarridoverde/coliving"
MARKER="src/main.ts"   # solo existe en el backend

red(){ printf '\033[31m%s\033[0m\n' "$*"; }
grn(){ printf '\033[32m%s\033[0m\n' "$*"; }
ylw(){ printf '\033[33m%s\033[0m\n' "$*"; }

# --- GUARD 1: compilación local del backend debe pasar antes de subir nada ---
ylw "▸ [1/4] Verificando compilación local del backend (tsc)…"
cd "$REPO"
export PATH="$HOME/.local/node-v20.20.2-darwin-arm64/bin:$PATH"
[ -f "$REPO/$MARKER" ] || { red "✗ ABORT: $REPO no parece el backend (falta $MARKER)"; exit 1; }
if ! "$NODE" node_modules/.bin/tsc --noEmit > /tmp/be-build.log 2>&1; then
  red "✗ tsc LOCAL falló. Deploy ABORTADO. Revisa /tmp/be-build.log:"
  grep -iE "error TS" /tmp/be-build.log | head -20 || true
  exit 1
fi
grn "  ✓ Compilación local OK"

# --- GUARD 2: link al servicio correcto POR ID + verificar destino EXACTO ---
ylw "▸ [2/4] Enlazando al servicio backend (por ID) y verificando destino…"
"$RW" link -p "$BE_PROJECT" -e production -s "$BE_SERVICE" >/dev/null 2>&1
STATUS="$("$RW" status 2>/dev/null || true)"
grep -q "$BE_PROJECT" <<<"$STATUS" || { red "✗ ABORT: Project ID no coincide."; echo "$STATUS" | grep -i 'Project ID'; exit 1; }
grep -q "$BE_SERVICE" <<<"$STATUS" || { red "✗ ABORT: service ID no coincide."; echo "$STATUS" | grep -i 'service ID'; exit 1; }
grep -q "coliving-production.up.railway.app" <<<"$STATUS" || { red "✗ ABORT: dominio no coincide."; echo "$STATUS" | grep -i 'url:'; exit 1; }
grn "  ✓ Destino verificado: $BE_SERVICE ($DOMAIN)"

UP_OUT="$("$RW" up --detach 2>&1)"; echo "$UP_OUT" | tail -3
DEP_ID="$(echo "$UP_OUT" | grep -oE 'id=[0-9a-f-]{36}' | head -1 | cut -d= -f2)"
[ -n "${DEP_ID:-}" ] || { red "✗ No pude obtener el deploy id. Abortado."; exit 1; }
grn "  ✓ Deploy lanzado: $DEP_ID"

# --- GUARD 3: esperar el ESTADO REAL del build vía GraphQL. No asumir éxito. ---
ylw "▸ [3/4] Esperando estado final del build (no se declara listo hasta SUCCESS)…"
TOKEN="$("$NODE" -e "const j=require('$HOME/.railway/config.json');const f=o=>{for(const k in o){if(k.toLowerCase().includes('token')&&typeof o[k]==='string')return o[k];if(o[k]&&typeof o[k]==='object'){const r=f(o[k]);if(r)return r}}return''};console.log(f(j))")"
STATUS_D="?"
for i in $(seq 1 60); do
  STATUS_D="$(curl -s -X POST https://backboard.railway.com/graphql/v2 \
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
    --data "{\"query\":\"query(\$id:String!){deployment(id:\$id){status}}\",\"variables\":{\"id\":\"$DEP_ID\"}}" \
    | "$NODE" -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{console.log(JSON.parse(d).data.deployment.status)}catch(e){console.log('?')}})")"
  printf '   %s → %s\n' "$(date +%H:%M:%S)" "$STATUS_D"
  case "$STATUS_D" in
    SUCCESS) break;;
    FAILED|CRASHED|REMOVED) red "✗ Deploy terminó en $STATUS_D. El sitio sigue con el deploy anterior. Revisa Railway."; exit 1;;
  esac
  sleep 15
done
[ "$STATUS_D" = "SUCCESS" ] || { red "✗ Timeout esperando el build."; exit 1; }
grn "  ✓ Build SUCCESS"

# --- GUARD 4: verificar EN VIVO que el dominio sirve la API NestJS (/health = 200) ---
ylw "▸ [4/4] Verificando en vivo que $DOMAIN sirve el backend…"
sleep 8
CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 25 "$DOMAIN/health" 2>&1)"
BODY="$(curl -s --max-time 25 "$DOMAIN/health" 2>&1)"
if [ "$CODE" != "200" ] || ! echo "$BODY" | grep -qi '"status":"ok"'; then
  red "✗ /health no responde 200/ok (fue: $CODE). NO está confirmado. Revisa manualmente."
  exit 1
fi
grn "  ✓ $DOMAIN/health → HTTP $CODE · $BODY"
echo ""
grn "════════════════════════════════════════════════"
grn " DEPLOY BACKEND VERIFICADO. API arriba y sana."
grn "════════════════════════════════════════════════"
