# FLUJO COMPLETO DE APLICACIÓN — LoLô Co-Living

## PASO 1️⃣: PROSPECTO COMPLETA FORMULARIO EN WEB

**URL:** `https://lolocoliving.com/apply`

**Formulario tiene 3 pasos:**
- PASO 1: Contacto (nombre, email, teléfono)
- PASO 2: Empleo (empleador, ingreso, tenure)
- PASO 3: Preferencias (mascotas, hijos, fumador, mudanza)

**Prospecto presiona:** `[ENVIAR APLICACIÓN]`

---

## PASO 2️⃣: SISTEMA CALCULA SCORE AUTOMÁTICAMENTE

**Backend ejecuta:** `POST /api/v1/apply`

```typescript
// SCORING LOGIC
if (dto.children === true)  → score = 0, auto_discard = true, razón = "CHILDREN"
if (dto.pets === true)      → score = 0, auto_discard = true, razón = "PETS"
if (dto.smoker === true)    → score = 0, auto_discard = true, razón = "SMOKER"

// Si no hay auto-discard:
score = calculateScore(dto)  // 0-100
  - occupancy_type = COUPLE → +10
  - employment estable (6+ meses) → +25
  - income ≥ 3x rent → +20
  - stay duration ≥ 12 meses → +10
  - etc...

// DETERMINE STATUS
if (auto_discard === true)   → status = "REJECTED"
else if (score >= 65)        → status = "QUALIFIED"
else                         → status = "WAITLIST"
```

---

## PASO 3️⃣: NOTIFICACIONES ENVIADAS AL MOMENTO

### 3A. EMAIL AL ADMIN

**Si status = REJECTED:**
```
Asunto: ❌ Nueva solicitud rechazada — LoLô CRM

Body:
"Nueva aplicación recibida y automáticamente rechazada.

❌ Razón: CHILDREN / PETS / SMOKER / FRAUD

Applicant: [nombre]
Email: [email]
Phone: [phone]

[BOTÓN] Ver en CRM"
```

**Si status = WAITLIST:**
```
Asunto: ⏳ Nueva aplicación — Lista de espera

Body:
"Applicant: [nombre]
Score: 45/100
Status: LISTA DE ESPERA

Revisar cuando haya disponibilidad.

[BOTÓN] Ver en CRM"
```

**Si status = QUALIFIED:**
```
Asunto: ✅ Nueva solicitud CALIFICADA — OFRECER VISITA

Body:
"🎯 CALIFICADO PARA VISITA

Applicant: [nombre]
Email: [email]
Phone: [phone]
Employer: Nissan
Income: $3,100/month
Occupancy: SINGLE
Desired Move-in: [date]
Stay Duration: 12 meses

SCORE: 90/100 ✅

[BOTÓN] Ver perfil completo
[BOTÓN] Agendar visita (ir a admin panel entrevistas)"
```

### 3B. SMS AL ADMIN

```
"[LoLô] Nueva aplicación: Daniel Garrido — Score 90/100 ✅ CALIFICADO. 
Ir a admin para agendar visita."
```

### 3C. EMAIL AL PROSPECTO (QUALIFIED ONLY)

```
Asunto: ¡Bienvenido! Tus opciones de visita — LoLô Co-Living

Body:
"¡Hola Daniel!

Tu perfil encaja perfectamente con LoLô Co-Living 🎉
Tu compatibilidad: 90/100 ✅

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

Si ningún horario te conviene, escríbenos y buscamos alternativa.

¡Nos vemos pronto!
—El equipo de LoLô"
```

---

## PASO 4️⃣: PROSPECTO ELIGE HORARIO Y RESPONDE EMAIL

**Prospecto recibe el email con horarios.**

**Acciones posibles:**
- A) Responde email: "Prefiero Domingo 15 a las 10:00 AM"
- B) Click en link "AGENDAR VISITA" (si lo agregamos) → UI para elegir

**Manual por ahora:** Prospecto responde email.

---

## PASO 5️⃣: ADMIN RECIBE RESPUESTA + CONFIRMA EN CRM

**Admin ve en panel:** `/admin/prospects`

**Prospecto tiene estado:** "WAITING_FOR_SLOT_CONFIRMATION"

**Admin ve respuesta:** "Prefiero Domingo 15 a las 10:00 AM"

**Admin hace:** 
1. Va a `/admin/entrevistas`
2. Asigna el slot: "Domingo 15 — 10:00 AM" a Daniel Garrido
3. Sistema marca: `slot_bookings.status = 'CONFIRMED'`

---

## PASO 6️⃣: CONFIRMACIÓN DE VISITA

### 6A. EMAIL AL ADMIN

```
Asunto: ✅ Visita agendada — Daniel Garrido

"Daniel Garrido confirmó su visita:

📅 Domingo, 15 de Julio de 2026
🕐 10:00 AM — 10:40 AM
🏠 Sala C · 116 Raspberry Lane, Smyrna, TN 37167

Contact: daniel.garrido.verde@gmail.com
Tel: +1 6159831991

[BOTÓN] Ver perfil
[BOTÓN] Enviar recordatorio SMS"
```

### 6B. SMS AL PROSPECTO

```
"Daniel, ¡perfecto! Tu visita está confirmada:
📅 Domingo, 15 de Julio
🕐 10:00 AM
📍 116 Raspberry Lane, Smyrna, TN

¿Alguna pregunta? Escríbenos a info@lolocoliving.com"
```

### 6C. EMAIL AL PROSPECTO

```
Asunto: Visita confirmada — 15 de Julio a las 10:00 AM ✅

"¡Daniel, perfecto!

Tu visita está confirmada:

📅 Domingo, 15 de Julio de 2026
🕐 10:00 AM — 10:40 AM
🏠 Sala C
📍 116 Raspberry Lane, Smyrna, TN 37167

Te esperamos 🏡

—El equipo de LoLô"
```

---

## PASO 7️⃣: RECORDATORIO 24H ANTES

**Sistema envía automáticamente (24h antes):**

### 7A. SMS AL PROSPECTO
```
"Daniel, tu visita a LoLô es MAÑANA a las 10:00 AM. 
📍 116 Raspberry Lane, Smyrna, TN. 
¿Preguntas? Contáctanos"
```

### 7B. EMAIL AL PROSPECTO
```
Asunto: Recordatorio: Tu visita a LoLô — Mañana 10:00 AM

"¡Hola Daniel!

Recordatorio de tu visita a LoLô:

📅 MAÑANA, 15 de Julio
🕐 10:00 AM
🏠 Sala C

¡Nos vemos!
—El equipo de LoLô"
```

---

## PASO 8️⃣: VISITA EN PERSONA

**Daniel llega a las 10:00 AM a la Sala C.**

**Admin/Tour Guide:**
- Muestra la propiedad
- Responde preguntas
- Evalúa: comportamiento, interés, solvencia

**Después:** Admin regresa a CRM para dar respuesta.

---

## PASO 9️⃣: ADMIN DA RESPUESTA — APROBAR O RECHAZAR

**URL:** `/admin/prospects/[daniel-id]`

**Admin ve:**
- Score: 90/100 ✅
- Visita: Confirmada ✅
- Datos completados: 95% ✅

**Admin elige UNO:**
- `[✅ APROBAR]` — Continuar con onboarding
- `[❌ RECHAZAR]` — Terminar proceso
- `[❓ REQUIERE INFO]` — Solicitar más documentos

### 9A. SI ADMIN PRESIONA: `[✅ APROBAR]`

**Backend ejecuta:**
```sql
UPDATE prospects SET status = 'APPROVED', approved_at = NOW() 
WHERE id = 'daniel-id'
```

**Sistema envía INMEDIATAMENTE:**

**Email al PROSPECTO:**
```
Asunto: 🎉 ¡Bienvenido a LoLô Co-Living! — Completa tu perfil

"¡Daniel!

¡Excelentes noticias! 🎉

Hemos aprobado tu solicitud. Ahora necesitamos completar 
tus datos para el contrato legal.

👉 PRÓXIMO PASO:
Haz click en este link para crear tu perfil completo y subir 
los documentos necesarios:

[BOTÓN] 🔗 Crear mi perfil en LoLô
https://lolocoliving.com/onboarding/[token-unique]

Este link expira en 7 días.

DOCUMENTOS QUE NECESITAMOS:
1. ID válida (Licencia de conducir o Pasaporte)
2. Comprobante de ingreso (últimas 2 nóminas o declaración de impuestos)
3. Referencias personales (nombre, teléfono, email)

Tiempo estimado: 10 minutos

¿Preguntas? Escríbenos a info@lolocoliving.com

¡Nos vemos pronto en LoLô!
—El equipo de LoLô"
```

**Email al ADMIN:**
```
Asunto: ✅ Prospecto aprobado — Daniel Garrido

"Daniel Garrido ha sido aprobado y recibió link de onboarding.

Esperando que complete su perfil.

Estado: PENDING_ONBOARDING
Link enviado: [timestamp]
Expira: [timestamp + 7 días]

[BOTÓN] Ver estado de onboarding"
```

---

## PASO 1️⃣0️⃣: PROSPECTO COMPLETA PERFIL + DOCUMENTOS

**URL:** `https://lolocoliving.com/onboarding/[token]`

**Prospecto llena:**

### Sección 1: DATOS PERSONALES
- Nombre completo ✓ (pre-llenado)
- Email ✓ (pre-llenado)
- Teléfono ✓ (pre-llenado)
- DOB (nuevo)
- Dirección actual (nuevo)
- Estado civil (nuevo)

### Sección 2: DATOS DE EMPLEO (VALIDAR INGRESO)
- Employer ✓ (pre-llenado)
- Job title (nuevo)
- Start date (nuevo)
- Monthly income (nuevo)

### Sección 3: REFERENCIAS PERSONALES
- Reference 1 name (nuevo)
- Reference 1 phone (nuevo)
- Reference 1 relationship (nuevo)
- Reference 2 name (nuevo)
- Reference 2 phone (nuevo)
- Reference 2 relationship (nuevo)

### Sección 4: DOCUMENTOS REQUERIDOS
- Upload ID (photo/scan) — REQUIRED
- Upload Pay stubs (2 últimas nóminas) — REQUIRED
- Upload Tax return (declaración de impuestos) — OPTIONAL

**Prospecto presiona:** `[ENVIAR PERFIL COMPLETO]`

---

## PASO 1️⃣1️⃣: ADMIN REVISA + APRUEBA DOCUMENTOS

**URL:** `/admin/prospects/[daniel-id]`

**Admin ve:**
- Datos personales completos ✓
- Documentos subidos ✓
- Ingreso verificado ✓

**Admin elige:**
- `[✅ APROBAR DOCUMENTOS]` — Continuar
- `[❌ RECHAZAR DOCUMENTOS]` — Solicitar correcciones
- `[❓ REQUERIR MÁS INFO]` — Pedir documentos adicionales

### 11A. SI ADMIN PRESIONA: `[✅ APROBAR DOCUMENTOS]`

**Backend ejecuta:**
```sql
UPDATE prospects SET status = 'DOCUMENTS_APPROVED', docs_approved_at = NOW()
WHERE id = 'daniel-id'

-- Trigger creates onboarding record with lease details
INSERT INTO leases (prospect_id, status, start_date, end_date, monthly_rent, ...)
VALUES (...)
```

**Sistema envía INMEDIATAMENTE:**

**Email al PROSPECTO:**
```
Asunto: 📋 Tu documento legal está listo — Firmar lease

"¡Daniel!

Tus documentos han sido aprobados ✅

Ahora necesitamos que firmes tu LEASE (contrato de alquiler).

📄 LEASE DETAILS:
- Propiedad: 116 Raspberry Lane, Smyrna, TN
- Unidad: Sala C
- Move-in: 1 de Agosto de 2026
- Lease duration: 12 meses
- Monthly rent: $1,200
- Security deposit: $1,200
- Total due at signing: $2,400

👉 FIRMAR LEASE:
Haz click en el link para revisar y firmar tu contrato 
(via DocuSign):

[BOTÓN] 📝 Firmar contrato de alquiler
https://docusign.com/signing/[envelope-id]

Este link expira en 3 días.

¿Preguntas sobre el lease? Escríbenos.

¡Bienvenido a LoLô!
—El equipo de LoLô"
```

**Email al ADMIN:**
```
Asunto: ✅ Documentos aprobados — Daniel Garrido — Enviar lease

"Daniel Garrido documentos aprobados.

Lease automáticamente generado y enviado para firma.

Estado: PENDING_LEASE_SIGNATURE
DocuSign envelope: [link]
Expira: [timestamp + 3 días]

[BOTÓN] Seguimiento de firma"
```

---

## PASO 1️⃣2️⃣: PROSPECTO FIRMA LEASE VÍA DOCUSIGN

**Prospecto recibe email de DocuSign.**

**Flujo DocuSign:**
1. Haz click en link
2. Revisa documento
3. Escribe tu nombre
4. Firma digitalmente
5. Click "FIRMAR"

**DocuSign webhook → Backend LoLô:**
```
Event: envelope_signed
Prospect: Daniel Garrido
Status: COMPLETED
Timestamp: [time]
```

**Backend ejecuta:**
```sql
UPDATE prospects SET status = 'LEASE_SIGNED', lease_signed_at = NOW()
WHERE id = 'daniel-id'
```

---

## PASO 1️⃣3️⃣: CONFIRMACIÓN FINAL + BIENVENIDA

**Sistema envía INMEDIATAMENTE:**

**Email al PROSPECTO:**
```
Asunto: 🎉 ¡Lease firmado! Tu move-in es en [N días]

"¡Daniel!

¡Tu lease ha sido firmado exitosamente! 🎉

📄 Lease status: SIGNED ✅
📅 Move-in: 1 de Agosto de 2026
💰 Total a pagar: $2,400
   - Rent (agosto): $1,200
   - Security deposit: $1,200

PRÓXIMOS PASOS:
1. Pagar $2,400 antes del 31 de Julio
2. Acordar hora de move-in (14:00 o 18:00)
3. Recoger llaves el día del move-in

Métodos de pago:
- Transferencia bancaria
- Tarjeta de crédito (ACH)
- Cheque

[BOTÓN] 💰 Pagar ahora
[BOTÓN] 📅 Agendar move-in

¡Te esperamos en LoLô!
—El equipo de LoLô"
```

**Email al ADMIN:**
```
Asunto: ✅ Lease FIRMADO — Daniel Garrido — Pending payment

"Daniel Garrido — Lease SIGNED

Status: READY_FOR_MOVE_IN
Due date: 31 de Julio
Amount: $2,400
Payment received: NO

[BOTÓN] Recordar pago
[BOTÓN] Ver perfil completo"
```

---

## PASO 1️⃣4️⃣: PROSPECTO PAGA

**Daniel va a:** `https://lolocoliving.com/payment/lease`

**Elige método:**
- Tarjeta de crédito (ACH)
- Transferencia bancaria
- Cheque

**Paga $2,400.**

**Sistema actualiza:**
```sql
UPDATE leases SET payment_received = true, paid_at = NOW()
WHERE id = [lease-id]

UPDATE prospects SET status = 'MOVE_IN_READY'
WHERE id = 'daniel-id'
```

**Email al PROSPECTO:**
```
Asunto: 💰 Pago recibido — ¡Estás listo para mudarte!

"¡Daniel!

Recibimos tu pago de $2,400 ✅

📅 Move-in: 1 de Agosto de 2026
🏠 Unidad: Sala C
📍 116 Raspberry Lane, Smyrna, TN 37167

¿HORA DE MOVE-IN?
Elige cuál prefieres:

[BOTÓN] 14:00 (2:00 PM)
[BOTÓN] 18:00 (6:00 PM)

Te enviaremos detalles finales:
- Código de puerta
- WiFi password
- Números de emergencia
- Contacto del property manager

¡Bienvenido a la familia LoLô!
—El equipo de LoLô"
```

**Email al ADMIN:**
```
Asunto: ✅ Pago RECIBIDO — Daniel Garrido — READY FOR MOVE-IN

"Daniel Garrido — Pago completado

Status: MOVE_IN_READY
Amount: $2,400
Received: [timestamp]

Esperando confirmación de hora de move-in.

[BOTÓN] Ver detalles"
```

---

## PASO 1️⃣5️⃣: MOVE-IN DAY

**Daniel elige hora y completa check-in:**

**Email al PROSPECTO (1 día antes):**
```
Asunto: ¡Mañana es tu move-in! — Detalles finales

"¡Daniel, mañana te mudas! 🏡

📅 1 de Agosto de 2026
🕐 14:00 (2:00 PM) [o la hora que eligió]
📍 116 Raspberry Lane, Smyrna, TN 37167

DETALLES DE ACCESO:
- Door code: 5847#
- WiFi: LoLo_5G
- WiFi password: [password]

CONTACTOS IMPORTANTES:
- Property Manager: Maria (615-xxx-xxxx)
- Maintenance: (615-yyy-yyyy)
- Emergency: (615-zzz-zzzz)

CHECK-IN:
Llega a las 14:00. Maria te estará esperando en la puerta.
Te dará las llaves y completaremos el check-in en 15 minutos.

¡Bienvenido a LoLô!
—El equipo de LoLô"
```

---

## ✅ ESTADO FINAL: RESIDENTE ACTIVO

```sql
UPDATE prospects SET status = 'RESIDENT' WHERE id = 'daniel-id'
INSERT INTO residents (prospect_id, move_in_date, lease_id, status) 
VALUES ('daniel-id', '2026-08-01', [lease-id], 'ACTIVE')
```

**Daniel ahora tiene acceso a:** `/portal/dashboard`

---

---

# 📊 RESUMEN VISUAL COMPLETO

```
PASO 1: Prospecto completa formulario
   ↓
PASO 2: Sistema calcula score (0-100)
   ↓
PASO 3: Notificaciones (Admin + SMS + Prospecto)
   ↓
        IF score < 65 → WAITLIST (fin)
        IF auto_discard → REJECTED (fin)
        IF score >= 65 → QUALIFIED (continuar)
   ↓
PASO 4: Prospecto elige horario (responde email)
   ↓
PASO 5: Admin confirma slot en admin panel
   ↓
PASO 6: Confirmación de visita (SMS + Email)
   ↓
PASO 7: Recordatorio 24h antes (SMS + Email)
   ↓
PASO 8: VISITA EN PERSONA (Sala C)
   ↓
PASO 9: Admin aprueba/rechaza
   ↓
        IF rechaza → REJECTED (fin)
        IF aprueba → CONTINUAR
   ↓
PASO 10: Prospecto completa perfil + documentos
   ↓
PASO 11: Admin aprueba documentos → Genera lease
   ↓
PASO 12: Prospecto firma lease (DocuSign)
   ↓
PASO 13: Confirmación + instrucciones de pago
   ↓
PASO 14: Prospecto paga $2,400
   ↓
PASO 15: Move-in day
   ↓
✅ RESIDENTE ACTIVO EN EL SISTEMA
```

---

# 🔴 FUNCIONALIDADES QUE NECESITAMOS PROGRAMAR

## YA IMPLEMENTADO ✅
- [x] Scoring automático
- [x] Email diferenciados por estado
- [x] Envío de horarios al prospecto
- [x] SMS al admin

## FALTA PROGRAMAR 🔴
- [ ] **Slot booking en admin panel** (asignar slot a prospecto)
- [ ] **Estado "APPROVED" después de visita** (botón en admin)
- [ ] **Formulario de onboarding** (crear perfil + documentos)
- [ ] **DocuSign integration** (generar y enviar lease)
- [ ] **Portal de pago** (cobrar $2,400)
- [ ] **Resident portal** (acceso post-move-in)
- [ ] **Check-in digital** (confirmación de move-in)

---

# 🎯 PRÓXIMO PASO

1. **Primero:** Testear PASOS 1-9 (application → visita → aprobación)
2. **Luego:** Implementar PASOS 10-15 (onboarding → pago → move-in)

¿Vamos a empezar a programar los pasos que faltan?
