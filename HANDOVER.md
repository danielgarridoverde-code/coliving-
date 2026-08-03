# LoLô Co-Living — Documento de traspaso

Última actualización: 2026-08-03.

Guía operativa del proyecto: qué es, dónde corre, cómo desplegarlo con seguridad,
y el estado honesto (qué está listo y qué falta). Léelo completo antes de tocar
producción.

---

## 1. Qué es y dónde corre (en producción, con usuarios reales)

Plataforma de gestión de coliving (propiedad "Raspberry Lane", Smyrna TN). Residentes
y administración la usan a diario.

| Pieza | Stack | URL producción | Railway (proyecto / servicio) |
|---|---|---|---|
| **Backend** (API) | NestJS + PostgreSQL | `https://coliving-production.up.railway.app` | proyecto `coliving` `c79065c7-…` / servicio `coliving` `b8e5c92a-…` |
| **Frontend** | Next.js 14 (App Router) | `https://lolocoliving.com` | proyecto `frontend` `0cf704c0-…` / servicio `frontend` `30788845-…` |
| **Base de datos** | PostgreSQL | — | servicio `Postgres-C1bM` (host `reseau.proxy.rlwy.net`) |

Node local para build/typecheck: `~/.local/node-v20.20.2-darwin-arm64/bin/node`.

⚠️ **Hay proyectos DUPLICADOS en la cuenta de Railway** (dos llamados "frontend",
uno "lolocoliving", "coliving"). Esto ya causó caídas por desplegar al servicio
equivocado. Por eso el deploy está BLINDADO (ver §3). Vale la pena limpiar los
duplicados desde el dashboard (pendiente).

---

## 2. Desarrollo local

```bash
# Backend (raíz del repo)
npm install
node_modules/.bin/tsc --noEmit        # typecheck
# El backend corre migraciones al arrancar (src/main.ts runMigrations)

# Frontend
cd frontend && npm install
node_modules/.bin/tsc --noEmit
npm run build
```

Variables de entorno viven en Railway (no en el repo; `.env` está gitignored).
Claves importantes en el backend: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`,
`RESEND_API_KEY`, `CORS_ORIGIN`, Twilio (`TWILIO_*`). El frontend apunta al backend
vía su config de API.

---

## 3. CÓMO DESPLEGAR (regla dura — no hay otra forma)

**Solo por los scripts blindados.** NUNCA uses `railway up/redeploy/down/delete`
crudos: hay un hook local que los bloquea, precisamente para no repetir la caída de
desplegar al proyecto equivocado.

```bash
bash scripts/deploy-backend.sh     # → coliving-production.up.railway.app
bash scripts/deploy-frontend.sh    # → lolocoliving.com
```

Cada script (4 guardas): (1) build/tsc local debe pasar; (2) enlaza al servicio
correcto **por ID** y verifica que proyecto+servicio+dominio coinciden, o **aborta**;
(3) espera el estado REAL del deploy hasta `SUCCESS` (no asume éxito); (4) verifica
**en vivo** (`/health` = 200 en backend; que el dominio sirva Next.js en frontend).

Notas:
- El servicio frontend tiene `rootDirectory=frontend`, por eso el script sube desde
  la **raíz** del repo, no desde `frontend/`.
- `git push` desde terminal **no** tiene credenciales; se pushea por **GitHub Desktop**.
  `railway up` sube el working tree, así que lo desplegado puede ir por delante de git
  (ver §6).
- Migraciones nuevas: crea `db/migrations/0NN_*.sql`; se aplican solas al bootear el
  backend (idempotentes con `IF NOT EXISTS`).

---

## 4. Base de datos

- PostgreSQL en Railway. Las migraciones (`db/migrations/*.sql`) se aplican al arrancar
  el backend y se registran en `_migrations_applied`.
- Multi-tenant por `company_id`; el acceso se hace vía `withTenantClient` (fija
  `app.company_id`) — todas las queries filtran por empresa. RLS existe como respaldo.
- Enums clave: `payment_method` (CASH/ZELLE/TRANSFER/CARD/OTHER), `obligation_status`,
  `resident_status` (PROSPECT/ACTIVE/SUSPENDED/EGRESSED/BLOCKED — NO INACTIVE).

---

## 5. Notas operativas

- **Auth:** JWT (HS256, 8h) con `sid` de sesión validado contra la tabla `sessions`
  (`ended_at IS NULL`). Rol `OWNER` tiene acceso total (salta `@Roles`).
- **Correo:** vía Resend (`info@lolocoliving.com`). DKIM/SPF OK pero **falta DMARC** →
  algunos correos pueden ir a spam. Configurar DMARC en Cloudflare (pendiente).
- **Zona horaria:** propiedad en US Central (America/Chicago); el admin opera desde
  México. Horarios de visita se muestran en hora Central (helper `frontend/src/lib/property-tz.ts`).
- **Bilingüe:** el portal tiene toggle EN/ES (`src/messages/en.ts` + `es.ts`, hook
  `useI18n`). Migración incompleta (ver §7).

---

## 6. Estado de Git (IMPORTANTE)

Producción acumuló **muchas sesiones** de cambios desplegados con `railway up` pero
**nunca commiteados**. Este branch (`chore/reconcile-prod-handover`) los reconcilia:
backend, frontend, migraciones 052–059, scripts de deploy, y deja de trackear `dist/`
(build artifact que estaba colado pese a estar en `.gitignore`).

**Para reconciliar tu repo con producción:** en GitHub Desktop, mergea/pushea el branch
`chore/reconcile-prod-handover` a `main` (es lineal sobre `main`, así que es un
fast-forward). Después, `main` reflejará lo que está en producción.

---

## 7. Estado honesto — qué está listo y qué falta

**Verificado y en vivo:**
- Sistema de **pagos** operativo: auto-reporte del residente (probado en vivo), recibo
  por correo en ambos flujos (residente→admin confirma, o admin marca directo), confirmar
  marca la renta pagada. Datos duplicados de agosto limpiados.
- **Cocina/lavandería**: arbitraje justo de la mejor hora, anti-abuso (no-show, extendido,
  acaparamiento), validado por simulación.
- **Proveedores** reusables en Gastos (probado en vivo).
- Visita manual de prospecto (notifica + bloquea la hora).
- Barrera de deploy (scripts + hook).

**Pendiente (gaps conocidos):**
1. **Bilingüe incompleto:** ~3 de 13 pantallas del portal migradas. Si un residente
   cambia a inglés, el resto sigue en español. Decidir: terminar i18n o quitar el toggle.
2. **Auditoría visual del portal incompleta:** faltan ~10 pantallas + mover el logout de
   la barra superior a Perfil.
3. **Sin pruebas automatizadas** de los caminos nuevos (pagos, arbitraje, proveedores);
   se verificaron a mano / simulación / en vivo.
4. **DMARC** faltante (correos a spam) — configurar en Cloudflare.
5. **Proyectos Railway duplicados** — limpiar desde el dashboard.
6. **Activación de contratos / MRR:** varios contratos quedan en SIGNED/SENT; el MRR
   reportado no refleja el real. Hay decisiones de negocio pendientes (contrato B:
   Neryda vs Rodolfo; F: anual vs trimestral).
7. **Fotos de la landing:** curadas pero solo hay habitaciones; falta exterior/cocina/áreas
   comunes.

---

## 8. Contexto y decisiones (memoria del proyecto)

El detalle fino de decisiones, correcciones y arquitectura está documentado en la memoria
del asistente (`~/.claude/projects/.../memory/`), incluyendo: sistema de pagos, turnos
cocina/lavandería, regla de deploy, arquitectura i18n, salida+depósito, y más.
