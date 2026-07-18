# FLUJO VISUAL DETALLADO — Lógica de Cada Acción

---

## 🔴 ACCIÓN 1: PROSPECTO COMPLETA FORMULARIO

```
┌─────────────────────────────────────────────────────┐
│ PROSPECTO ENTRA A: https://lolocoliving.com/apply  │
└──────────────────┬──────────────────────────────────┘
                   │
                   ↓
        ┌──────────────────────────┐
        │  PASO 1: CONTACTO        │
        ├──────────────────────────┤
        │ • Nombre: Daniel Garrido │
        │ • Email: [email]         │
        │ • Teléfono: [phone]      │
        │ [SIGUIENTE]              │
        └──────────────────────────┘
                   │
                   ↓
        ┌──────────────────────────┐
        │  PASO 2: EMPLEO          │
        ├──────────────────────────┤
        │ • Employer: Nissan       │
        │ • Tenure: 24 meses       │
        │ • Income: $3,100/month   │
        │ [SIGUIENTE]              │
        └──────────────────────────┘
                   │
                   ↓
        ┌──────────────────────────┐
        │  PASO 3: PREFERENCIAS    │
        ├──────────────────────────┤
        │ • Children: ☐ NO         │
        │ • Pets: ☐ NO             │
        │ • Smoker: ☐ NO           │
        │ • Move-in: [date]        │
        │ [ENVIAR APLICACIÓN]      │
        └──────────────────────────┘
                   │
                   ↓ [ENVIAR]
        ┌──────────────────────────────────┐
        │ POST /api/v1/apply               │
        │                                  │
        │ Backend recibe datos formulario  │
        └──────────────────┬───────────────┘
                           │
                           ↓

═══════════════════════════════════════════════════════════════════
```

---

## 🔴 ACCIÓN 2: BACKEND VALIDA DATOS

```
┌──────────────────────────────────────┐
│ VALIDACIÓN 1: AUTO-REJECT CHECK      │
├──────────────────────────────────────┤
│                                      │
│ ¿children === true?                  │
│   ✓ SI → RECHAZA (RAZÓN: CHILDREN)   │
│   ✗ NO → Continuar                   │
│                                      │
│ ¿pets === true?                      │
│   ✓ SI → RECHAZA (RAZÓN: PETS)       │
│   ✗ NO → Continuar                   │
│                                      │
│ ¿smoker === true?                    │
│   ✓ SI → RECHAZA (RAZÓN: SMOKER)     │
│   ✗ NO → Continuar                   │
│                                      │
└──────────────────┬───────────────────┘
                   │
                   ↓ (Si RECHAZA en este paso)
        ┌─────────────────────────────┐
        │ SALTAR A: PASO 3D           │
        │ Status = REJECTED           │
        │ Enviar emails de RECHAZO    │
        └─────────────────────────────┘
                   │
                   ├─ Email Admin: ❌ Rechazado
                   ├─ Email Prospecto: ❌ No califica
                   └─ DB: status = 'REJECTED'
                        ↓
                   🛑 FIN DEL FLUJO

═════════════════════════════════════════════════════════════════════
```

---

## 🔴 ACCIÓN 3: FRAUD CHECK

```
┌──────────────────────────────────────────────────┐
│ VALIDACIÓN 2: FRAUD CHECK                        │
├──────────────────────────────────────────────────┤
│                                                  │
│ Query BD: ¿Existe aplicación similar en 180 días?
│                                                  │
│ SELECT * FROM prospects                         │
│ WHERE company_id = $1                           │
│   AND (email = $2 OR phone = $3)                │
│   AND created_at >= NOW() - '180 days'          │
│                                                  │
│ Resultado: 0 registros                          │
│   ✓ NO FRAUD → Continuar                        │
│                                                  │
│ Resultado: 1+ registros                         │
│   ✓ FRAUD DETECTADO → RECHAZA                   │
│   Razón: DUPLICATE_EMAIL_180_DAYS               │
│                                                  │
└──────────────────┬───────────────────────────────┘
                   │
                   ↓ (Si FRAUDE)
        ┌─────────────────────────────┐
        │ SALTAR A: PASO 3D           │
        │ Status = REJECTED           │
        │ Enviar emails de RECHAZO    │
        └─────────────────────────────┘
                   │
                   ├─ Email Admin: ❌ Fraude detectado
                   ├─ Email Prospecto: ❌ No califica
                   └─ DB: status = 'REJECTED'
                        ↓
                   🛑 FIN DEL FLUJO

═════════════════════════════════════════════════════════════════════
```

---

## 🔴 ACCIÓN 4: CALCULAR SCORE

```
┌─────────────────────────────────────────────────┐
│ CÁLCULO DE SCORE (0-100)                        │
├─────────────────────────────────────────────────┤
│                                                 │
│ score = 0                                       │
│                                                 │
│ 1️⃣ OCCUPANCY TYPE                             │
│    if occupancy === 'COUPLE' → score += 10     │
│    else (SINGLE)              → score += 20 ✓  │
│    Current score: 20                           │
│                                                 │
│ 2️⃣ EMPLOYMENT STABILITY                       │
│    if employer && tenure >= 6 months → +25 ✓   │
│    (Daniel: Nissan, 24 meses)                  │
│    Current score: 45                           │
│                                                 │
│ 3️⃣ INCOME RATIO (vs $1,200 min rent)          │
│    ratio = 3100 / 1200 = 2.58                  │
│    if ratio >= 3     → +20                      │
│    if ratio >= 2.5   → +15 ✓                   │
│    if ratio >= 2     → +8                      │
│    Current score: 60                           │
│                                                 │
│ 4️⃣ STAY DURATION                              │
│    if duration >= 12 months → +10 ✓            │
│    (Daniel: 12 meses)                          │
│    Current score: 70                           │
│                                                 │
│ 5️⃣ ARRIVAL TIME (bonus, no aplica)            │
│    → +0                                        │
│                                                 │
│ FINAL SCORE: 70/100 ✅                         │
│                                                 │
│ is_qualified = (score >= 65)                   │
│ Result: TRUE ✅                                │
│                                                 │
└──────────────────┬────────────────────────────┘
                   │
                   ↓

═════════════════════════════════════════════════════════════════════
```

---

## 🔴 ACCIÓN 5: VERIFICAR DISPONIBILIDAD DE HABITACIONES

```
┌──────────────────────────────────────────────┐
│ VERIFICACIÓN: ¿HAY HABITACIONES DISPONIBLES? │
├──────────────────────────────────────────────┤
│                                              │
│ Query BD:                                    │
│                                              │
│ SELECT id, name, status FROM rooms           │
│ WHERE company_id = '928e76f4-...'            │
│   AND status = 'AVAILABLE'                   │
│                                              │
│ Resultados:                                  │
│ ┌──────────────┐                            │
│ │ id | name | status |                      │
│ ├──────────────┤                            │
│ │ 1  │ Sala A│ OCCUPIED │ ✗                 │
│ │ 2  │ Sala B│ OCCUPIED │ ✗                 │
│ │ 3  │ Sala C│ AVAILABLE│ ✓                 │
│ └──────────────┘                            │
│                                              │
│ hasAvailableRooms = true                    │
│                                              │
└──────────────────┬──────────────────────────┘
                   │
                   ↓

═════════════════════════════════════════════════════════════════════
```

---

## 🔴 ACCIÓN 6: DETERMINAR STATUS Y ENVIAR EMAILS

```
┌────────────────────────────────────────────────────────────┐
│ DECISIÓN FINAL: ¿QUÉ STATUS?                              │
├────────────────────────────────────────────────────────────┤
│                                                            │
│ Condición 1: is_qualified? (score >= 65)                  │
│   → TRUE ✓                                                │
│                                                            │
│ Condición 2: hasAvailableRooms? (Sala C disponible)       │
│   → TRUE ✓                                                │
│                                                            │
│ RESULTADO: CASO A ✅                                      │
│ ┌────────────────────────────────────────────────┐       │
│ │ Status = 'QUALIFIED'                           │       │
│ │ Action = OFERTA DE HORARIOS                    │       │
│ │                                                │       │
│ │ Fetch SLOTS:                                   │       │
│ │ SELECT s.id, s.slot_datetime, r.name           │       │
│ │ FROM visit_slots s                             │       │
│ │ INNER JOIN rooms r ON r.id = s.room_id         │       │
│ │ WHERE s.company_id = '928e76f4-...'            │       │
│ │   AND s.status = 'AVAILABLE'                   │       │
│ │   AND r.status = 'ACTIVE'                      │       │
│ │ LIMIT 5                                        │       │
│ │                                                │       │
│ │ Resultado: 5 slots encontrados                 │       │
│ │ ✓ Domingo 15 10:00 AM                          │       │
│ │ ✓ Domingo 15 14:00 PM                          │       │
│ │ ✓ Domingo 15 16:00 PM                          │       │
│ │ ✓ Martes 17 09:00 AM                           │       │
│ │ ✓ Martes 17 11:00 AM                           │       │
│ └────────────────────────────────────────────────┘       │
│                                                            │
└──────────────────┬─────────────────────────────────────────┘
                   │
                   ↓ [ENVIAR EMAILS]

    ┌──────────────────────────┬──────────────────────────┬────────────────────┐
    │                          │                          │                    │
    ↓                          ↓                          ↓                    ↓
┌─────────────┐        ┌─────────────────┐      ┌──────────────────┐  ┌────────────────┐
│ ADMIN EMAIL │        │ ADMIN SMS       │      │ PROSPECTO EMAIL  │  │ DB UPDATE      │
├─────────────┤        ├─────────────────┤      ├──────────────────┤  ├────────────────┤
│ Asunto:     │        │ "Daniel Garrido │      │ Asunto: "¡Bien-  │  │ INSERT INTO    │
│ ✅ CALIFI-  │        │  completó apli- │      │ venido! Tus op-  │  │ prospects(...) │
│ CADO        │        │  cación — Score │      │ ciones de visita"│  │ VALUES (       │
│             │        │  70/100 CALIFI- │      │                  │  │  '928e76f4..',│
│ Body:       │        │  CADO. Ir a     │      │ Body:            │  │  'Daniel',     │
│ • Name      │        │  admin para     │      │ • Score: 70/100  │  │  'Garrido',    │
│ • Email     │        │  agendar."      │      │ • 5 horarios     │  │  'daniel@..',  │
│ • Score     │        │                 │      │ • "Responde este │  │  70,           │
│ • Botones   │        │                 │      │   email"         │  │  false,        │
│   - Ver     │        │                 │      │                  │  │  'QUALIFIED',  │
│   - Agendar │        │                 │      │ [Email env]      │  │  '[...]'       │
│             │        │                 │      │                  │  │ )              │
│ [Email env] │        │ [SMS enviado]   │      │                  │  │                │
└─────────────┘        └─────────────────┘      └──────────────────┘  └────────────────┘
      │                         │                        │                    │
      └─────────────────────────┴────────────────────────┴────────────────────┘
                                │
                                ↓

═══════════════════════════════════════════════════════════════════════════════
```

---

## 🔴 COMPARATIVA: LOS 4 CASOS

```
┌────────────────────────────────────────────────────────────────────────────┐
│                          TABLA DE DECISIONES                              │
├─────────────┬──────────┬──────────┬──────────┬─────────────────────────────┤
│ CASO        │ Qualify  │ Has Room │ Status   │ Acción                      │
├─────────────┼──────────┼──────────┼──────────┼─────────────────────────────┤
│ A ✅ IDEAL  │ TRUE     │ TRUE     │QUALIFIED│ → Enviar 5 horarios         │
│             │ (70+)    │ (Sala C) │         │ → Admin elige slot          │
│             │          │          │         │ → Visita + Onboarding       │
│             │          │          │         │ → Residente                 │
├─────────────┼──────────┼──────────┼──────────┼─────────────────────────────┤
│ B ⏳ ESPERA │ TRUE     │ FALSE    │WAITLIST  │ → Email: "Calificas pero   │
│             │ (70+)    │ (Nada)   │         │   no hay rooms"             │
│             │          │          │         │ → Esperar disponibilidad    │
│             │          │          │         │ → Recontactar en 30 días    │
├─────────────┼──────────┼──────────┼──────────┼─────────────────────────────┤
│ C ⏳ LISTA  │ FALSE    │ TRUE/FAL │WAITLIST  │ → Email: "Revisando tu     │
│   DE ESPERA │ (<65)    │ (No imp) │         │   perfil"                   │
│             │          │          │         │ → No ofrecer horarios       │
│             │          │          │         │ → Revisión periódica        │
├─────────────┼──────────┼──────────┼──────────┼─────────────────────────────┤
│ D ❌ REJECT │ N/A      │ N/A      │REJECTED  │ → Email: "No calificas"     │
│  (Auto)     │ (hijos,  │ (no imp) │         │ → Causa: CHILDREN/PETS/     │
│             │ mascotas │          │         │   SMOKER/FRAUD              │
│             │ fumador) │          │         │ → Fin                       │
└─────────────┴──────────┴──────────┴──────────┴─────────────────────────────┘
```

---

## 🔴 FLUJO VISUAL COMPLETO (TODO JUNTO)

```
                        ┌────────────────────────┐
                        │ PROSPECTO COMPLETA     │
                        │ FORMULARIO (3 PASOS)   │
                        └──────────┬─────────────┘
                                   │
                                   ↓
                        ┌────────────────────────┐
                        │ POST /api/v1/apply     │
                        └──────────┬─────────────┘
                                   │
                        ┌──────────┴──────────┐
                        │                     │
                        ↓                     ↓
              ┌──────────────────┐  ┌──────────────────┐
              │ AUTO-REJECT?     │  │ (Sin auto-reject)│
              │ hijos/mascotas   │  │ Continuar        │
              │ fumador/fraude   │  └────────┬─────────┘
              │                  │           │
              ├─ SI → CASO D ❌  │           ↓
              │                  │  ┌────────────────────┐
              └──────────────────┘  │ FRAUD CHECK        │
                        │           │ ¿Duplicate email?  │
                        │           └────────┬───────────┘
                        │                    │
                        │         ┌──────────┴─────────┐
                        │         │                    │
                        │         ↓                    ↓
                        │    ┌─────────┐      ┌────────────────┐
                        │    │ SI FRAUD│      │ NO FRAUD       │
                        │    │CASO D ❌ │      │ Continuar      │
                        │    └─────────┘      └────────┬────────┘
                        │                             │
                        │                             ↓
                        │                   ┌──────────────────────┐
                        │                   │ CALCULAR SCORE       │
                        │                   │ (0-100)              │
                        │                   │                      │
                        │                   │ Score final: 70/100  │
                        │                   │ qualified = TRUE     │
                        │                   └────────┬─────────────┘
                        │                           │
                        │                           ↓
                        │                ┌──────────────────────┐
                        │                │ VERIFICAR ROOMS      │
                        │                │ ¿Sala C disponible?  │
                        │                │ hasRooms = TRUE      │
                        │                └────────┬─────────────┘
                        │                        │
        ┌───────────────┴───────────────────────┴─┐
        │                                         │
        ↓                                         ↓
  ┌─────────────┐                       ┌──────────────────┐
  │ CASO D ❌   │                       │ CASO A ✅ O B ⏳ │
  │ RECHAZA     │                       │ Evaluar rooms    │
  ├─────────────┤                       └────────┬─────────┘
  │ Status:     │                               │
  │ REJECTED    │                ┌──────────────┴──────────────┐
  │             │                │                             │
  │ Email Admin │         ┌──────────────┐           ┌──────────────┐
  │ Email Prosp │         │ CASO A ✅    │           │ CASO B ⏳    │
  │             │         │ Rooms = TRUE │           │ Rooms = FALSE│
  │ 🛑 FIN      │         │              │           │              │
  └─────────────┘         │ FETCH SLOTS  │           │ Status:      │
        │                 │ (5 horarios) │           │ WAITLIST     │
        │                 │              │           │              │
        │                 │ Email Admin  │           │ Email Prosp: │
        │                 │ Email SMS    │           │ "Calificas   │
        │                 │ Email Prosp  │           │  pero sin    │
        │                 │ (5 horarios) │           │  disponib."  │
        │                 │              │           │              │
        │                 │ Status:      │           │ Email Admin  │
        │                 │ QUALIFIED    │           │              │
        │                 │              │           │ 🛑 FIN       │
        │                 │ ↓            │           └──────────────┘
        │                 │ PASO 4       │                 │
        │                 │ Prospecto    │                 │
        │                 │ elige        │                 │
        │                 │ horario      │                 │
        │                 │              │                 │
        │                 │ ↓            │                 │
        │                 │ PASO 5       │                 │
        │                 │ Admin        │                 │
        │                 │ confirma     │                 │
        │                 │ en panel     │                 │
        │                 │              │                 │
        │                 │ ↓            │                 │
        │                 │ PASO 6       │                 │
        │                 │ SMS + Email  │                 │
        │                 │ confirma     │                 │
        │                 │              │                 │
        │                 │ ↓            │                 │
        │                 │ PASO 7       │                 │
        │                 │ Reminder 24h │                 │
        │                 │              │                 │
        │                 │ ↓            │                 │
        │                 │ PASO 8       │                 │
        │                 │ VISITA       │                 │
        │                 │              │                 │
        │                 │ ↓            │                 │
        │                 │ PASO 9       │                 │
        │                 │ Admin aprue- │                 │
        │                 │ ba/rechaza   │                 │
        │                 │              │                 │
        │                 │ SI APRUEBA:  │                 │
        │                 │              │                 │
        │                 │ ↓            │                 │
        │                 │ PASO 10-14   │                 │
        │                 │ Onboarding   │                 │
        │                 │ Lease        │                 │
        │                 │ Payment      │                 │
        │                 │ Move-in      │                 │
        │                 │              │                 │
        │                 │ ✅ RESIDENT  │                 │
        │                 └──────────────┘                 │
        │                                                  │
        └──────────────────────────────────────────────────┘
```

---

## 📊 RESUMEN EN CÓDIGO

```typescript
// MAIN FLOW
async apply(dto: ApplyProspectDto) {
  
  // ACCIÓN 1: Auto-reject check
  if (dto.children || dto.pets || dto.smoker) {
    return rejectProspect(dto, 'CHILDREN|PETS|SMOKER');  // CASO D
  }
  
  // ACCIÓN 2: Fraud check
  const fraudCheck = await fraudService.check(dto.email, dto.phone);
  if (!fraudCheck.passed) {
    return rejectProspect(dto, fraudCheck.reason);  // CASO D
  }
  
  // ACCIÓN 3: Calculate score
  const score = calculateScore(dto);  // 0-100
  const qualified = score >= 65;
  
  // ACCIÓN 4: Check rooms
  const rooms = await db.query(
    'SELECT id FROM rooms WHERE status = $1',
    ['AVAILABLE']
  );
  const hasRooms = rooms.length > 0;
  
  // ACCIÓN 5: Determine status and send emails
  if (!qualified) {
    // CASO C: No califica
    await sendWaitlistEmail(dto);
    return { status: 'WAITLIST', score, message: 'Revisando...' };
  }
  
  if (!hasRooms) {
    // CASO B: Califica pero no hay rooms
    await sendQualifiedNoRoomsEmail(dto);
    return { status: 'WAITLIST', score, message: 'Te tomaremos en cuenta' };
  }
  
  // CASO A: Califica + hay rooms
  const slots = await fetchAvailableSlots(dto.company_id);
  await sendQualifiedWithSlotsEmail(dto, slots);
  await sendAdminEmail(dto, score);
  await sendAdminSms(dto, score);
  
  return { 
    status: 'QUALIFIED', 
    score, 
    slots: slots.length,
    message: 'Recibirás opciones de visita por email'
  };
}
```

---

✅ **FLUJO COMPLETO Y LÓGICA DE CADA ACCIÓN VISIBLE**
