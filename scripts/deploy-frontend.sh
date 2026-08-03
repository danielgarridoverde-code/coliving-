#!/usr/bin/env bash
#
# deploy-frontend.sh — Deploy BLINDADO del frontend de LoLô a lolocoliving.com
#
# Por qué existe: el 2026-07-17 el sitio se cayó porque (a) un build del BACKEND
# quedó activo en el servicio del frontend, y (b) se dieron por "listos" deploys
# que en realidad habían FALLADO. Este script hace imposible repetir ambos errores:
# apunta SIEMPRE al servicio correcto, espera el estado real del build, y NO declara
# éxito hasta comprobar en vivo que lolocoliving.com sirve Next.js (no NestJS).
#
# Uso:  bash scripts/deploy-frontend.sh
set -euo pipefail

# --- Identidad FIJA del servicio dueño de lolocoliving.com (verificado 2026-07-18) ---
FE_PROJECT="0cf704c0-b5f9-4809-93e2-526fe7fe3161"   # project "frontend"
FE_SERVICE="30788845-e388-49c4-9e8d-6455c761788d"   # svc "frontend" (Next.js)
FE_ENV="9a3f60de-4d00-4cd3-a826-af16419dde75"       # production
DOMAIN="https://lolocoliving.com"

NODE="$HOME/.local/node-v20.20.2-darwin-arm64/bin/node"
RW="$HOME/.local/node-v20.20.2-darwin-arm64/lib/node_modules/@railway/cli/bin/railway"
REPO="/Users/danielgarridoverde/coliving"

red(){ printf '\033[31m%s\033[0m\n' "$*"; }
grn(){ printf '\033[32m%s\033[0m\n' "$*"; }
ylw(){ printf '\033[33m%s\033[0m\n' "$*"; }

# --- GUARD 1: build local del frontend debe pasar antes de subir nada ---
ylw "▸ [1/4] Verificando build local del frontend…"
cd "$REPO/frontend"
export PATH="$HOME/.local/node-v20.20.2-darwin-arm64/bin:$PATH"
rm -rf .next
if ! npm run build > /tmp/fe-build.log 2>&1; then
  red "✗ El build LOCAL falló. Deploy ABORTADO. Revisa /tmp/fe-build.log:"
  grep -iE "Failed to compile|Module not found|Error:" /tmp/fe-build.log | head -20 || true
  exit 1
fi
grn "  ✓ Build local OK"

# --- GUARD 2: link al servicio correcto y subir desde la RAÍZ (rootDirectory=frontend) ---
ylw "▸ [2/4] Subiendo al servicio frontend (dueño de lolocoliving.com)…"
cd "$REPO"
"$RW" link -p "$FE_PROJECT" -e production -s frontend >/dev/null 2>&1
UP_OUT="$("$RW" up --detach 2>&1)"
echo "$UP_OUT" | tail -3
DEP_ID="$(echo "$UP_OUT" | grep -oE 'id=[0-9a-f-]{36}' | head -1 | cut -d= -f2)"
if [ -z "${DEP_ID:-}" ]; then red "✗ No pude obtener el deploy id. Abortado."; exit 1; fi
grn "  ✓ Deploy lanzado: $DEP_ID"

# --- GUARD 3: esperar el ESTADO REAL del build. No asumir éxito. ---
ylw "▸ [3/4] Esperando estado final del build (no se declara listo hasta SUCCESS)…"
TOKEN="$($NODE -e "const j=require('$HOME/.railway/config.json');const f=o=>{for(const k in o){if(k.toLowerCase().includes('token')&&typeof o[k]==='string')return o[k];if(o[k]&&typeof o[k]==='object'){const r=f(o[k]);if(r)return r}}return''};console.log(f(j))")"
STATUS="?"
for i in $(seq 1 50); do
  STATUS="$(curl -s -X POST https://backboard.railway.com/graphql/v2 \
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
    --data "{\"query\":\"query(\$id:String!){deployment(id:\$id){status}}\",\"variables\":{\"id\":\"$DEP_ID\"}}" \
    | $NODE -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{console.log(JSON.parse(d).data.deployment.status)}catch(e){console.log('?')}})")"
  printf '   %s → %s\n' "$(date +%H:%M:%S)" "$STATUS"
  case "$STATUS" in
    SUCCESS) break;;
    FAILED|CRASHED|REMOVED) red "✗ Deploy terminó en $STATUS. El sitio sigue con el deploy anterior. Revisa Railway."; exit 1;;
  esac
  sleep 15
done
[ "$STATUS" = "SUCCESS" ] || { red "✗ Timeout esperando el build."; exit 1; }
grn "  ✓ Build SUCCESS"

# --- GUARD 4: verificar EN VIVO que el dominio sirve Next.js, NO NestJS ---
ylw "▸ [4/4] Verificando en vivo que lolocoliving.com sirve el frontend…"
sleep 8
BODY="$(curl -s --max-time 25 "$DOMAIN/login" 2>&1)"
CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 25 "$DOMAIN/login" 2>&1)"
if echo "$BODY" | grep -qi "Cannot GET"; then
  red "✗ PELIGRO: el dominio devuelve el 404 de NestJS (backend servido en el frontend). NO está arreglado."
  exit 1
fi
if ! echo "$BODY" | grep -qiE "_next/static|__NEXT"; then
  red "✗ La respuesta no parece Next.js. Verifica manualmente antes de confiar."
  exit 1
fi
grn "  ✓ lolocoliving.com/login → HTTP $CODE y sirve Next.js"
echo ""
grn "════════════════════════════════════════════════"
grn " DEPLOY VERIFICADO. Sitio arriba y sirviendo el frontend."
grn "════════════════════════════════════════════════"
