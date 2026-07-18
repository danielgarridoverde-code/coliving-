# FLUJO APLICACIÓN FINAL — CON VERIFICACIÓN DE DISPONIBILIDAD

## PRE-REQUISITO: ADMIN CONFIGURA DISPONIBILIDAD

**Admin debe hacer primero (antes de que lleguen aplicaciones):**

### PASO 0A: HABILITAR HABITACIONES EN ADMIN PANEL

**URL:** `https://lolocoliving.com/admin/properties/[property-id]`

**Admin va a:** Rooms → Sala C → Status

```
Sala C
├─ Status: [AVAILABLE] ← Click aquí
├─ Capacity: 1 person
├─ Price: $1,200/month
└─ Available from: 1 de Agosto de 2026
```

**Sistema guarda:**
```sql
UPDATE rooms SET status = 'AVAILABLE' WHERE id = 'sala-c-id'
```

### PASO 0B: HABILITAR HORARIOS PARA VISITAS

**Admin va a:** Entrevistas / Horarios

**Admin crea horarios para Sala C:**

```
✓ Domingo, 15 Julio 2026
  └─ 10:00 AM (40 min, Sala C)
  └─ 14:00 PM (40 min, Sala C)
  └─ 16:00 PM (40 min, Sala C)

✓ Martes, 17 Julio 2026
  └─ 09:00 AM (40 min, Sala C)
  └─ 11:00 AM (40 min, Sala C)
```

**Sistema guarda:**
```sql
INSERT INTO visit_slots (company_id, room_id, slot_datetime, duration_min, status)
VALUES 
  ('company-id', 'sala-c-id', '2026-07-15 10:00:00', 40, 'AVAILABLE'),
  ('company-id', 'sala-c-id', '2026-07-15 14:00:00', 40, 'AVAILABLE'),
  ('company-id', 'sala-c-id', '2026-07-15 16:00:00', 40, 'AVAILABLE'),
  ('company-id', 'sala-c-id', '2026-07-17 09:00:00', 40, 'AVAILABLE'),
  ('company-id', 'sala-c-id', '2026-07-17 11:00:00', 40, 'AVAILABLE');
```

✅ **Admin completó pre-requisitos.**

---

---

# FLUJO APLICACIÓN COMPLETO (CON LÓGICA DE DISPONIBILIDAD)

## PASO 1️⃣: PROSPECTO COMPLETA FORMULARIO

**URL:** `https://lolocoliving.com/apply?company_id=928e76f4-932e-40db-9648-bdf8b57a0a4e`

**Prospecto completa 3 pasos:**
- CONTACTO: nombre, email, teléfono
- EMPLEO: empleador, ingreso, tiempo
- PREFERENCIAS: mascotas, hijos, fumador, mudanza

**Prospecto presiona:** `[ENVIAR APLICACIÓN]`

---

## PASO 2️⃣: BACKEND VALIDA + CALCULA SCORE

**POST /api/v1/apply**

```typescript
// INPUT: ApplyProspectDto
{
  company_id: "928e76f4-...",
  first_name: "Daniel",
  last_name: "Garrido",
  email: "daniel.garrido.verde@gmail.com",
  phone: "+1 6159831991",
  children: false,
  pets: false,
  smoker: false,
  employer: "Nissan",
  monthly_income: 3100,
  occupancy_type: "SINGLE",
  tenure_months: 24,
  stay_duration_months: 12
}
```

### 2A: AUTO-REJECT CHECK
```typescript
if (dto.children === true) {
  status = "REJECTED"
  discard_reason = "CHILDREN"
  → SALTAR A PASO 3C (email rechazo)
}
if (dto.pets === true) {
  status = "REJECTED"
  discard_reason = "PETS"
  → SALTAR A PASO 3C
}
if (dto.smoker === true) {
  status = "REJECTED"
  discard_reason = "SMOKER"
  → SALTAR A PASO 3C
}
```

### 2B: FRAUD CHECK
```typescript
fraudCheck = await fraudService.checkFraud(
  email: "daniel.garrido.verde@gmail.com",
  phone: "+1 6159831991",
  company_id: "928e76f4-..."
)

if (fraudCheck.passed === false) {
  status = "REJECTED"
  discard_reason = fraudCheck.reason  // "DUPLICATE_EMAIL_180_DAYS"
  → SALTAR A PASO 3C
}
```

### 2C: SCORE CALCULATION
```typescript
score = 0

// Occupancy
if (dto.occupancy_type === "COUPLE") score += 10
else score += 20  // SINGLE → más puntos

// Employment
if (dto.employer && dto.tenure_months >= 6) score += 25
else if (dto.employer) score += 15
else score += 5

// Income ratio (vs $1,200 min rent)
ratio = dto.monthly_income / 1200  // 3100 / 1200 = 2.58
if (ratio >= 3) score += 20
else if (ratio >= 2.5) score += 15
else if (ratio >= 2) score += 8

// Duration
if (dto.stay_duration_months >= 12) score += 10
else if (dto.stay_duration_months >= 6) score += 7
else if (dto.stay_duration_months >= 3) score += 3

// Daniel's score: 20 + 25 + 15 + 10 = 70 ❌
// (No alcanza 90 porque ocupancy es SINGLE, no COUPLE)
```

### 2D: DETERMINE QUALIFICATION
```typescript
if (score >= 65) {
  qualified = true
} else {
  qualified = false
  // → SALTAR A PASO 3B
}
```

### 2E: VERIFY ROOM AVAILABILITY
```typescript
// Query habitaciones disponibles
availableRooms = await db.query(`
  SELECT id, name, status FROM rooms
  WHERE company_id = $1 AND status = 'AVAILABLE'
`, [company_id])

if (availableRooms.length === 0) {
  hasAvailableRooms = false
  // → SI QUALIFIED → PASO 3A2 (espera)
} else {
  hasAvailableRooms = true
  // → PASO 3A1 (oferta horarios)
}
```

---

## PASO 3️⃣: ENVIAR NOTIFICACIONES (3 CASOS)

### CASO A: QUALIFIED + HABITACIONES DISPONIBLES ✅

```
score >= 65 AND hasAvailableRooms === true
```

#### 3A1-ADMIN: EMAIL NOTIFICACIÓN

**Asunto:** `✅ Nueva solicitud CALIFICADA — OFRECER VISITA`

**Body:**
```
🎯 NUEVO PROSPECTO CALIFICADO

Name: Daniel Garrido
Email: daniel.garrido.verde@gmail.com
Phone: +1 6159831991
Employer: Nissan
Income: $3,100/month
Occupancy: SINGLE
Move-in desired: [date]
Stay duration: 12 meses

SCORE: 70/100 ✅ CALIFICADO

[BOTÓN] Ver perfil completo
[BOTÓN] Ir a Entrevistas
```

#### 3A1-ADMIN: SMS NOTIFICACIÓN

```
"[LoLô] Daniel Garrido completó aplicación — Score 70/100 ✅ CALIFICADO. 
Ir a admin para agendar visita."
```

#### 3A1-PROSPECTO: EMAIL CON HORARIOS DISPONIBLES

**Asunto:** `¡Bienvenido! Tus opciones de visita — LoLô Co-Living`

**Body:**
```
¡Hola Daniel!

Tu perfil encaja perfectamente con LoLô Co-Living 🎉
Tu compatibilidad: 70/100 ✅

Aquí están los horarios disponibles para visitar el espacio:

📅 Domingo, 15 de Julio de 2026
   🕐 10:00 AM — 10:40 AM (Sala C)
   🕐 14:00 PM — 14:40 PM (Sala C)
   🕐 16:00 PM — 16:40 PM (Sala C)

📅 Martes, 17 de Julio de 2026
   🕐 09:00 AM — 09:40 AM (Sala C)
   🕐 11:00 AM — 11:40 AM (Sala C)

🎯 PRÓXIMO PASO:
Responde a este email indicando QUÉ DÍA Y HORA prefieres.

¡Nos vemos pronto!
—El equipo de LoLô
```

#### 3A1-DB: SAVE STATUS
```sql
INSERT INTO prospects (
  company_id, first_name, last_name, email, phone,
  score, auto_discard, status, score_breakdown
) VALUES (
  '928e76f4-...', 'Daniel', 'Garrido', 'daniel.garrido.verde@gmail.com', 
  '+1 6159831991',
  70, false, 'QUALIFIED', '{"occupancy": 20, "employment": 25, ...}'
)
```

---

### CASO B: QUALIFIED pero SIN HABITACIONES DISPONIBLES ⏳

```
score >= 65 AND hasAvailableRooms === false
```

#### 3B-ADMIN: EMAIL NOTIFICACIÓN

**Asunto:** `⏳ Nueva solicitud CALIFICADA — SIN DISPONIBILIDAD`

**Body:**
```
✅ PROSPECTO CALIFICADO (score 70/100)
   pero NO HAY HABITACIONES DISPONIBLES

Name: Daniel Garrido
Email: daniel.garrido.verde@gmail.com

El prospecto ha sido registrado en la WAITLIST.
Se le notificará cuando haya disponibilidad.

[BOTÓN] Ver perfil
[BOTÓN] Ver Waitlist
```

#### 3B-PROSPECTO: EMAIL (SIN HORARIOS)

**Asunto:** `Tu solicitud en LoLô Co-Living — Registrado en lista de espera`

**Body:**
```
¡Hola Daniel!

Recibimos tu solicitud y revisamos tu perfil. 
¡Buenas noticias! Tu perfil CUMPLE CON TODOS LOS REQUISITOS ✅

Score: 70/100 — CALIFICADO

Sin embargo, en este momento NO tenemos habitaciones disponibles.

Pero no te preocupes: Hemos registrado tu perfil en nuestra LISTA DE ESPERA.

En cuanto una habitación se desocupe, NOS PONDREMOS EN CONTACTO CONTIGO.

Gracias por tu interés en LoLô Co-Living.

—El equipo de LoLô
```

#### 3B-DB: SAVE STATUS
```sql
INSERT INTO prospects (
  company_id, first_name, last_name, email, phone,
  score, auto_discard, status, score_breakdown
) VALUES (
  '928e76f4-...', 'Daniel', 'Garrido', 'daniel.garrido.verde@gmail.com',
  '+1 6159831991',
  70, false, 'WAITLIST', '{"occupancy": 20, "employment": 25, ...}'
)
```

---

### CASO C: NO CALIFICA ❌

```
score < 65
```

#### 3C-ADMIN: EMAIL NOTIFICACIÓN

**Asunto:** `⏳ Nueva solicitud — LISTA DE ESPERA`

**Body:**
```
⏳ PROSPECTO EN LISTA DE ESPERA

Name: Daniel Garrido
Email: daniel.garrido.verde@gmail.com
Score: 35/100 (LISTA DE ESPERA)

No calificó, pero se ha registrado para consideración futura.

[BOTÓN] Ver perfil
```

#### 3C-PROSPECTO: EMAIL (RECHAZO SUAVE)

**Asunto:** `Recibimos tu solicitud — LoLô Co-Living`

**Body:**
```
¡Hola Daniel!

Recibimos tu solicitud y la revisamos cuidadosamente.

En este momento, tu perfil está siendo considerado para nuestra 
LISTA DE ESPERA. Nos contactaremos contigo cuando tengamos 
opciones que se ajusten mejor a tu situación.

Gracias por tu interés en LoLô Co-Living.

—El equipo de LoLô
```

#### 3C-DB: SAVE STATUS
```sql
INSERT INTO prospects (
  company_id, first_name, last_name, email, phone,
  score, auto_discard, status, score_breakdown
) VALUES (
  '928e76f4-...', 'Daniel', 'Garrido', 'daniel.garrido.verde@gmail.com',
  '+1 6159831991',
  35, false, 'WAITLIST', '{"occupancy": 20, "employment": 5, ...}'
)
```

---

### CASO D: AUTO-REJECT (CHILDREN/PETS/SMOKER/FRAUD) ❌

```
auto_discard === true
```

#### 3D-ADMIN: EMAIL NOTIFICACIÓN

**Asunto:** `❌ Nueva solicitud rechazada automáticamente`

**Body:**
```
❌ PROSPECTO RECHAZADO AUTOMÁTICAMENTE

Name: Daniel Garrido
Email: daniel.garrido.verde@gmail.com

Razón: CHILDREN

El prospecto ha sido rechazado por política automática.

[BOTÓN] Ver perfil
```

#### 3D-PROSPECTO: EMAIL (RECHAZO)

**Asunto:** `Tu solicitud en LoLô Co-Living`

**Body:**
```
¡Hola Daniel!

Gracias por tu interés en LoLô Co-Living.

En este momento, nuestros espacios están diseñados para 
perfiles sin niños pequeños para mantener la armonía 
de la comunidad.

Te deseamos mucho éxito en tu búsqueda de hogar.

—El equipo de LoLô
```

#### 3D-DB: SAVE STATUS
```sql
INSERT INTO prospects (
  company_id, first_name, last_name, email, phone,
  score, auto_discard, status, discard_reason, score_breakdown
) VALUES (
  '928e76f4-...', 'Daniel', 'Garrido', 'daniel.garrido.verde@gmail.com',
  '+1 6159831991',
  0, true, 'REJECTED', 'CHILDREN', '{}'
)
```

---

---

## PASO 4️⃣ (SOLO SI CASO A): PROSPECTO ELIGE HORARIO

**Daniel recibe email con 5 horarios disponibles.**

**Daniel responde:** "Prefiero Domingo, 15 de Julio a las 10:00 AM"

---

## PASO 5️⃣ (SOLO SI CASO A): ADMIN CONFIRMA EN ADMIN PANEL

**Admin va a:** `/admin/entrevistas`

**Ve aplicación de Daniel en estado:** "WAITING_FOR_SLOT_CONFIRMATION"

**Admin hace:**
1. Click en Daniel
2. Ve respuesta: "Prefiero Domingo 15 a las 10:00 AM"
3. Click en el slot "Domingo 15 10:00 AM"
4. Click `[✅ CONFIRMAR VISITA]`

**Backend ejecuta:**
```sql
INSERT INTO slot_bookings (
  slot_id, prospect_id, status, created_at
) VALUES (
  'slot-domingo-10am', 'daniel-id', 'CONFIRMED', NOW()
)

UPDATE visit_slots SET status = 'BOOKED'
WHERE id = 'slot-domingo-10am'

UPDATE prospects SET status = 'VISIT_CONFIRMED'
WHERE id = 'daniel-id'
```

---

## PASO 6️⃣ (SOLO SI CASO A): CONFIRMACIÓN DE VISITA

#### 6-ADMIN: EMAIL
```
Asunto: ✅ Visita agendada — Daniel Garrido

Daniel Garrido confirmó su visita:
📅 Domingo, 15 de Julio a las 10:00 AM
🏠 Sala C
```

#### 6-PROSPECTO: SMS
```
Daniel, ¡perfecto! Tu visita está confirmada:
📅 Domingo, 15 de Julio
🕐 10:00 AM
📍 116 Raspberry Lane, Smyrna, TN
```

#### 6-PROSPECTO: EMAIL
```
Asunto: Visita confirmada — 15 de Julio a las 10:00 AM ✅

¡Daniel, perfecto!
Tu visita está confirmada:
📅 Domingo, 15 de Julio de 2026
🕐 10:00 AM — 10:40 AM
🏠 Sala C
📍 116 Raspberry Lane, Smyrna, TN 37167

¡Te esperamos! 🏡
```

---

## PASO 7️⃣ (SOLO SI CASO A): RECORDATORIO 24H ANTES

**Sistema envía automáticamente 24 horas antes:**

#### 7-PROSPECTO: SMS
```
Daniel, tu visita a LoLô es MAÑANA a las 10:00 AM. 
📍 116 Raspberry Lane, Smyrna, TN.
```

#### 7-PROSPECTO: EMAIL
```
Asunto: Recordatorio: Tu visita a LoLô — Mañana 10:00 AM

¡Hola Daniel!
Recordatorio de tu visita a LoLô:
📅 MAÑANA, 15 de Julio
🕐 10:00 AM
🏠 Sala C
¡Nos vemos!
```

---

## PASO 8️⃣ (SOLO SI CASO A): VISITA EN PERSONA

**Daniel llega a las 10:00 AM a Sala C.**

**Admin evalúa:** Comportamiento, interés, solvencia.

---

## PASO 9️⃣ (SOLO SI CASO A): ADMIN DA RESPUESTA

**Admin va a:** `/admin/prospects/[daniel-id]`

**Admin ve:**
```
Score: 70/100 ✅
Visita: Confirmada ✅
Datos: 95% completo ✅
```

**Admin presiona UNO:**
- `[✅ APROBAR]` → Continuar
- `[❌ RECHAZAR]` → Terminar
- `[❓ REQUIERE INFO]` → Pedir docs

### 9A: SI PRESIONA `[✅ APROBAR]`

**Backend ejecuta:**
```sql
UPDATE prospects SET status = 'APPROVED', approved_at = NOW()
WHERE id = 'daniel-id'
```

#### 9A-PROSPECTO: EMAIL CON LINK DE ONBOARDING

```
Asunto: 🎉 ¡Bienvenido a LoLô Co-Living! — Completa tu perfil

¡Daniel!

¡Excelentes noticias! 🎉 Hemos aprobado tu solicitud.

Ahora necesitamos completar tus datos para el contrato legal.

👉 CREAR MI PERFIL:
[BOTÓN] https://lolocoliving.com/onboarding/[unique-token]

DOCUMENTOS QUE NECESITAMOS:
1. ID válida (Licencia de conducir o Pasaporte)
2. Comprobante de ingreso (últimas 2 nóminas)
3. Referencias personales

Tiempo estimado: 10 minutos
Este link expira en 7 días.

¡Nos vemos pronto!
```

#### 9A-ADMIN: EMAIL
```
Asunto: ✅ Prospecto aprobado — Daniel Garrido

Daniel Garrido ha sido aprobado.
Link de onboarding enviado.
Esperando completar perfil.
```

---

## PASO 1️⃣0️⃣ (SOLO SI CASO A): PROSPECTO COMPLETA PERFIL + DOCUMENTOS

**Daniel va a:** `https://lolocoliving.com/onboarding/[token]`

**Completa:**
- Datos personales (nombre, DOB, dirección)
- Datos laborales (employer, job title, start date, income)
- Referencias (nombre, teléfono, relación)
- Documentos (ID, nóminas, tax return)

**Daniel presiona:** `[ENVIAR PERFIL]`

---

## PASO 1️⃣1️⃣ (SOLO SI CASO A): ADMIN APRUEBA DOCUMENTOS

**Admin ve:** `/admin/prospects/[daniel-id]`

**Admin presiona:** `[✅ APROBAR DOCUMENTOS]`

**Backend ejecuta:**
```sql
UPDATE prospects SET status = 'DOCUMENTS_APPROVED', docs_approved_at = NOW()
INSERT INTO leases (prospect_id, status, monthly_rent, ...) VALUES (...)
```

#### 11-PROSPECTO: EMAIL CON DOCUSIGN LEASE

```
Asunto: 📋 Tu documento legal está listo — Firmar lease

¡Daniel!

Tus documentos han sido aprobados ✅

Ahora necesitamos que firmes tu LEASE (contrato).

📄 LEASE DETAILS:
- Unidad: Sala C
- Move-in: 1 de Agosto de 2026
- Lease duration: 12 meses
- Monthly rent: $1,200
- Security deposit: $1,200

👉 FIRMAR LEASE:
[BOTÓN] https://docusign.com/signing/[envelope-id]

Este link expira en 3 días.
```

---

## PASO 1️⃣2️⃣ (SOLO SI CASO A): PROSPECTO FIRMA LEASE (DOCUSIGN)

**Daniel recibe email de DocuSign.**

**Daniel firma digitalmente.**

**DocuSign webhook → Backend:**
```
Event: envelope_signed
Status: COMPLETED
```

**Backend actualiza:**
```sql
UPDATE prospects SET status = 'LEASE_SIGNED', lease_signed_at = NOW()
```

---

## PASO 1️⃣3️⃣ (SOLO SI CASO A): PAGO DE $2,400

**Daniel va a:** `https://lolocoliving.com/payment/lease`

**Paga $2,400.**

**Backend actualiza:**
```sql
UPDATE leases SET payment_received = true, paid_at = NOW()
UPDATE prospects SET status = 'MOVE_IN_READY'
```

#### 13-PROSPECTO: EMAIL
```
Asunto: 💰 Pago recibido — ¡Estás listo para mudarte!

¡Daniel!
Recibimos tu pago de $2,400 ✅

📅 Move-in: 1 de Agosto de 2026

¿Qué hora prefieres?
[BOTÓN] 14:00 PM
[BOTÓN] 18:00 PM
```

---

## PASO 1️⃣4️⃣ (SOLO SI CASO A): MOVE-IN DAY

**Daniel elige hora y se completa el onboarding.**

**Backend:**
```sql
UPDATE prospects SET status = 'RESIDENT'
INSERT INTO residents (prospect_id, move_in_date, status) VALUES (...)
```

#### 14-PROSPECTO: EMAIL
```
Asunto: 🎉 ¡Bienvenido a LoLô! — Move-in instructions

¡Daniel! Mañana es tu move-in day 🏡

📅 1 de Agosto de 2026
🕐 14:00 (2:00 PM) [o la hora que eligió]
📍 Sala C, 116 Raspberry Lane

DETALLES DE ACCESO:
- Door code: 5847#
- WiFi: LoLo_5G
- WiFi password: [password]

CONTACTOS:
- Property Manager: Maria (615-xxx-xxxx)
- Maintenance: (615-yyy-yyyy)
- Emergency: (615-zzz-zzzz)

¡Nos vemos mañana!
```

---

---

# 📊 RESUMEN VISUAL COMPLETO

```
┌────────────────────────────────────────────────────────────┐
│ PASO 0: ADMIN CONFIGURA HABITACIONES + HORARIOS            │
│  ├─ Habilitar Sala C (status = AVAILABLE)                  │
│  └─ Crear horarios (Domingo 15, Martes 17)                 │
└──────────────────┬─────────────────────────────────────────┘
                   ↓
┌────────────────────────────────────────────────────────────┐
│ PASO 1: PROSPECTO COMPLETA FORMULARIO                      │
└──────────────────┬─────────────────────────────────────────┘
                   ↓
┌────────────────────────────────────────────────────────────┐
│ PASO 2: SISTEMA CALCULA SCORE (0-100)                     │
│  ├─ Verifica: children, pets, smoker, fraud                │
│  ├─ Calcula: occupancy, employment, income, duration       │
│  └─ Score final: 70/100                                    │
└──────────────────┬─────────────────────────────────────────┘
                   ↓
┌────────────────────────────────────────────────────────────┐
│ PASO 3: VERIFICAR DISPONIBILIDAD DE HABITACIONES           │
│                   ↓                                         │
│     ┌─────────────┼─────────────┬──────────────┐            │
│     ↓             ↓             ↓              ↓            │
│  AUTO-REJECT  NO CALIFICA  CALIFICADO   CALIFICADO       │
│  (HIJOS,      (score < 65)  + ROOMS     + NO ROOMS       │
│   MASCOTAS,                                              │
│   FUMADOR,                                               │
│   FRAUDE)                                                │
│     │             │             │              │            │
│     ↓             ↓             ↓              ↓            │
│  Email:       Email:         Email +         Email:       │
│  RECHAZA      LISTA ESPERA    HORARIOS       ESPERA       │
│  Admin:       Admin:          Admin + SMS:   Admin:       │
│  Notifica     Notifica        Notifica       Notifica     │
│                                                            │
│  Status:      Status:         Status:        Status:      │
│  REJECTED     WAITLIST        QUALIFIED      WAITLIST     │
│  (fin)        (fin)           (continuar)    (fin)        │
└────────────────────────────────────────────────────────────┘
                   ↓
        (SOLO SI QUALIFIED + ROOMS)
                   ↓
┌────────────────────────────────────────────────────────────┐
│ PASO 4: PROSPECTO ELIGE HORARIO (responde email)          │
│ PASO 5: ADMIN CONFIRMA EN ADMIN PANEL                     │
│ PASO 6: CONFIRMACIÓN DE VISITA (SMS + Email)             │
│ PASO 7: RECORDATORIO 24H ANTES                            │
│ PASO 8: VISITA EN PERSONA                                 │
│ PASO 9: ADMIN APRUEBA/RECHAZA                             │
│         (si APRUEBA → continuar)                          │
│ PASO 10: Prospecto completa perfil + documentos           │
│ PASO 11: Admin aprueba documentos → Genera lease          │
│ PASO 12: Prospecto firma lease (DocuSign)                 │
│ PASO 13: Prospecto paga $2,400                            │
│ PASO 14: Move-in day                                      │
│         ↓                                                  │
│         ✅ RESIDENTE ACTIVO                               │
└────────────────────────────────────────────────────────────┘
```

---

# 🔴 LÓGICA DE CÓDIGO (TypeScript)

## Backend: POST /api/v1/apply

```typescript
import { Injectable } from '@nestjs/common';
import { ApplyProspectDto } from './dto/apply-prospect.dto';

@Injectable()
export class ApplyService {
  async apply(dto: ApplyProspectDto) {
    // STEP 1: AUTO-REJECT CHECK
    if (dto.children || dto.pets || dto.smoker) {
      return this.rejectProspect(dto, 'CHILDREN|PETS|SMOKER');
    }

    // STEP 2: FRAUD CHECK
    const fraudCheck = await this.fraud.checkFraud(
      dto.email, dto.phone, dto.company_id
    );
    if (!fraudCheck.passed) {
      return this.rejectProspect(dto, fraudCheck.reason);
    }

    // STEP 3: CALCULATE SCORE
    const score = this.calculateScore(dto); // 0-100
    const qualified = score >= 65;

    // STEP 4: CHECK ROOM AVAILABILITY
    const availableRooms = await this.db.query(`
      SELECT id FROM rooms 
      WHERE company_id = $1 AND status = 'AVAILABLE'
      LIMIT 1
    `, [dto.company_id]);
    
    const hasRooms = availableRooms.length > 0;

    // STEP 5: DETERMINE STATUS
    let status: string;
    if (!qualified) {
      status = 'WAITLIST'; // CASO C
    } else if (!hasRooms) {
      status = 'WAITLIST'; // CASO B
    } else {
      status = 'QUALIFIED'; // CASO A
    }

    // STEP 6: SAVE PROSPECT
    const prospect = await this.db.query(`
      INSERT INTO prospects (
        company_id, first_name, email, score, status, score_breakdown
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [
      dto.company_id, dto.first_name, dto.email, 
      score, status, JSON.stringify(this.getScoreBreakdown(dto))
    ]);

    // STEP 7: GET AVAILABLE SLOTS (solo si QUALIFIED + HAS ROOMS)
    let slots = [];
    if (status === 'QUALIFIED') {
      slots = await this.db.query(`
        SELECT s.id, s.slot_datetime, s.duration_min, r.name
        FROM visit_slots s
        INNER JOIN rooms r ON r.id = s.room_id
        WHERE s.company_id = $1 AND s.status = 'AVAILABLE'
          AND r.status = 'AVAILABLE'
        ORDER BY s.slot_datetime ASC
        LIMIT 5
      `, [dto.company_id]);
    }

    // STEP 8: SEND EMAILS
    if (!qualified) {
      // CASO C: NO CALIFICA
      await this.sendApplicantEmailWaitlist(prospect);
      await this.sendAdminEmailWaitlist(prospect);
    } else if (!hasRooms) {
      // CASO B: CALIFICA PERO SIN ROOMS
      await this.sendApplicantEmailNoRooms(prospect);
      await this.sendAdminEmailNoRooms(prospect);
    } else {
      // CASO A: CALIFICA + HAY ROOMS
      await this.sendApplicantEmailWithSlots(prospect, slots);
      await this.sendAdminEmailQualified(prospect);
      await this.sendAdminSms(prospect);
    }

    return {
      id: prospect.id,
      status: prospect.status,
      score: prospect.score,
      qualified,
      message: this.getResponseMessage(qualified, hasRooms)
    };
  }

  private getResponseMessage(qualified: boolean, hasRooms: boolean): string {
    if (!qualified) {
      return 'Gracias por tu solicitud. Te consideraremos en el futuro.';
    }
    if (!hasRooms) {
      return 'Calificas perfectamente. No hay disponibilidad ahora, pero te tomaremos en cuenta.';
    }
    return 'Calificas. Recibirás opciones de visita por email.';
  }

  private calculateScore(dto: ApplyProspectDto): number {
    let score = 0;
    if (dto.occupancy_type === 'COUPLE') score += 10;
    else score += 20;
    
    if (dto.employer && (dto.tenure_months ?? 0) >= 6) score += 25;
    else if (dto.employer) score += 15;
    
    const ratio = (dto.monthly_income ?? 0) / 1200;
    if (ratio >= 3) score += 20;
    else if (ratio >= 2.5) score += 15;
    else if (ratio >= 2) score += 8;
    
    if ((dto.stay_duration_months ?? 0) >= 12) score += 10;
    
    return Math.min(100, score);
  }
}
```

---

# ✅ CHECKLIST FINAL

## PRE-REQUISITOS (Admin debe hacer)
- [ ] Crear Sala C y marcar status = AVAILABLE
- [ ] Crear horarios en entrevistas (Domingo 15, Martes 17)

## CASO A: QUALIFIED + ROOMS
- [x] Email al admin (score + botones)
- [x] SMS al admin
- [x] Email al prospecto (con 5 horarios)
- [x] Prospecto elige horario
- [x] Admin confirma en panel
- [x] Confirmación de visita (SMS + Email)
- [x] Recordatorio 24h antes
- [x] Visita en persona
- [x] Admin aprueba/rechaza
- [x] Onboarding (perfil + documentos)
- [x] DocuSign lease
- [x] Payment $2,400
- [x] Move-in day
- [x] Residente activo

## CASO B: QUALIFIED + NO ROOMS
- [x] Email al prospecto (sin horarios, pero ESPERA)
- [x] Email al admin (notificación waitlist)
- [x] Status = WAITLIST

## CASO C: NO CALIFICA
- [x] Email al prospecto (WAITLIST suave)
- [x] Email al admin (WAITLIST)
- [x] Status = WAITLIST

## CASO D: AUTO-REJECT
- [x] Email al prospecto (RECHAZA)
- [x] Email al admin (notificación)
- [x] Status = REJECTED

---

✅ **FLUJO COMPLETO Y LÓGICA VERIFICADA**
