# CHECKLIST: IMPLEMENTACIÓN DEL FLUJO COMPLETO

## 📋 PLAN EJECUTIVO

**Objetivo:** Sistema de aplicación FUNCIONAL al 100% con pruebas

**Timeline:** 1 semana

**Responsable:** Skill Application Flow Manager

---

## 🔴 FASE 1: BACKEND (Día 1-2)

### TAREA 1.1: Mejorar POST /apply endpoint
```
Archivo: src/modules/crm/apply.controller.ts

CAMBIOS:
□ Verificar auto-reject (children, pets, smoker) ✅ EXISTE
□ Verificar fraud check ✅ EXISTE
□ Calcular score ✅ EXISTE
□ NUEVO: Verificar disponibilidad de habitaciones
   - Query: SELECT COUNT(*) FROM rooms WHERE status='AVAILABLE'
   - Si 0 → hasRooms = false
□ NUEVO: Determinar status basado en (qualified, hasRooms)
□ NUEVO: Fetch slots SOLO si CASO A
□ NUEVO: Guardar status correcto en BD
□ NUEVO: Llamar a diferentes sendEmail() según caso

TESTING:
□ CASO A (70/100, rooms available) → QUALIFIED
□ CASO B (70/100, NO rooms) → WAITLIST
□ CASO C (45/100) → WAITLIST
□ CASO D (auto-reject) → REJECTED
```

---

### TAREA 1.2: Crear sendQualifiedWithSlotsEmail()
```
Archivo: src/modules/crm/apply.controller.ts

CREAR función que:
□ Recibe: prospect, score, 5 slots
□ Email subject: "¡Bienvenido! Tus opciones de visita"
□ Email body contiene:
   - Score: 70/100
   - 5 horarios en tabla
   - BOTÓN: [AGENDAR VISITA] → https://lolocoliving.com/book/[token]
   - Texto: "Haz click para confirmar tu horario favorito"
□ Envía vía Resend
```

---

### TAREA 1.3: Crear sendQualifiedNoRoomsEmail()
```
Archivo: src/modules/crm/apply.controller.ts

CREAR función que:
□ Recibe: prospect, score
□ Email subject: "Tu solicitud en LoLô — Lista de espera"
□ Email body:
   - "¡Buenas noticias! Calificas (Score 70/100) ✅"
   - "PERO no tenemos habitaciones disponibles ahora"
   - "Hemos guardado tu perfil. Te contactaremos cuando haya disponibilidad"
   - Botón opcional: [NOTIFICARME CUANDO HAY DISPONIBILIDAD]
```

---

### TAREA 1.4: Crear sendWaitlistEmail()
```
Archivo: src/modules/crm/apply.controller.ts

CREAR función que:
□ Recibe: prospect, score
□ Email subject: "Recibimos tu solicitud"
□ Email body:
   - "Hemos recibido tu solicitud (Score: 45/100)"
   - "Tu perfil está siendo revisado"
   - "Te contactaremos cuando tengamos opciones disponibles"
```

---

### TAREA 1.5: Crear sendRejectionEmail()
```
Archivo: src/modules/crm/apply.controller.ts

CREAR función que:
□ Recibe: prospect, reason (CHILDREN/PETS/SMOKER/FRAUD)
□ Email subject: "Tu solicitud en LoLô"
□ Email body (varía por razón):
   - CHILDREN: "Nuestros espacios están diseñados para perfiles sin niños"
   - PETS: "Nuestros espacios están diseñados para perfiles sin mascotas"
   - SMOKER: "Nuestros espacios están diseñados para no-fumadores"
   - FRAUD: "Hemos detectado una aplicación previa similar"
```

---

### TAREA 1.6: Endpoint para confirmar visita
```
Archivo: src/modules/crm/apply.controller.ts

CREAR nuevo endpoint:
□ GET /visit-confirmation/:token
□ Válida: token, slot_id, prospect_id
□ Acción:
   - Crear registro en slot_bookings (prospect_id, slot_id, status='CONFIRMED')
   - Actualizar prospects: status = 'VISIT_SCHEDULED'
   - Enviar email: "Visita confirmada para [fecha] [hora]"
   - Enviar SMS: "Visita confirmada. Dirección: 116 Raspberry Lane"
   - Retorna: JSON success

TESTING:
□ Token válido → Confirma visita ✅
□ Token expirado (>7 días) → Error
□ Slot ya booked → Error
```

---

### TAREA 1.7: Endpoint para cancelar visita
```
Archivo: src/modules/crm/apply.controller.ts

CREAR nuevo endpoint:
□ POST /visit-cancellation/:slot_booking_id
□ Body: { reason?: string }
□ Acción:
   - Buscar slot_bookings.id
   - Actualizar: status = 'CANCELLED'
   - Actualizar visit_slots: status = 'AVAILABLE'
   - Enviar email: "Visita cancelada. ¿Quieres otro horario?"
   - Retorna: JSON con otros horarios disponibles

TESTING:
□ Cancela visita → Slot vuelve a AVAILABLE ✅
□ Email enviado ✅
```

---

### TAREA 1.8: Endpoint para no-show
```
Archivo: src/modules/crm/apply.controller.ts

CREAR nuevo endpoint:
□ POST /visit-no-show/:slot_booking_id
□ Body: { admin_notes?: string }
□ Acción:
   - Actualizar slot_bookings: status = 'NO_SHOW', admin_notes
   - Enviar email: "Notamos que no llegaste... ¿Problema?"
   - Email incluye: [REAGENDAR] [NO ME INTERESA]
   - Retorna: JSON

TESTING:
□ Admin marca como no-show ✅
□ Email enviado ✅
□ Prospecto puede reagendar ✅
```

---

## 🟡 FASE 2: DB MIGRATIONS (Día 2)

### TAREA 2.1: Agregar campos a prospects
```
Archivo: db/migrations/053_update_prospects_for_flow.sql

ALTER TABLE prospects ADD COLUMN (
  visit_scheduled_at TIMESTAMPTZ,           -- Cuando se agendó visita
  visit_confirmed_at TIMESTAMPTZ,           -- Cuando confirmó
  visit_completed_at TIMESTAMPTZ,           -- Cuando fue la visita
  onboarding_started_at TIMESTAMPTZ,        -- Cuando empezó onboarding
  onboarding_expires_at TIMESTAMPTZ,        -- Cuándo expira (7 días)
  lease_sent_at TIMESTAMPTZ,                -- Cuándo se envió lease
  lease_expires_at TIMESTAMPTZ,             -- Cuándo expira (3 días)
  lease_signed_at TIMESTAMPTZ,              -- Cuándo firmó
  payment_due_at TIMESTAMPTZ,               -- Cuándo debe pagar
  payment_received_at TIMESTAMPTZ,          -- Cuándo pagó
  move_in_scheduled_at TIMESTAMPTZ,         -- Día del mudanza
  move_in_confirmed_at TIMESTAMPTZ,         -- Confirmó que llegó
  consent_background_check BOOLEAN,         -- Consiente verificación
  consent_privacy BOOLEAN,                  -- Consiente privacidad
  consent_timestamp TIMESTAMPTZ             -- Cuándo consintió
);
```

---

### TAREA 2.2: Mejorar slot_bookings table
```
Archivo: db/migrations/053_update_slot_bookings.sql

ALTER TABLE slot_bookings ADD COLUMN (
  confirmation_token VARCHAR(255),          -- Token para confirmar
  confirmation_token_expires_at TIMESTAMPTZ,-- Expira en 7 días
  confirmed_at TIMESTAMPTZ,                 -- Cuándo confirmó
  admin_notes TEXT,                         -- Notas del admin (no-show, etc)
  cancellation_reason TEXT                  -- Por qué canceló
);

CREATE INDEX idx_slot_bookings_token 
  ON slot_bookings(confirmation_token);
```

---

## 🟢 FASE 3: FRONTEND (Día 3)

### TAREA 3.1: Página de confirmación de visita
```
Archivo: frontend/src/app/book/[token]/page.tsx

CREAR página que:
□ Válida token en URL
□ Muestra:
   - Nombre del prospecto
   - Fecha y hora de la visita (con zona horaria)
   - Dirección (116 Raspberry Lane, Smyrna, TN)
   - Botón: [✅ CONFIRMO ESTA VISITA]
   - Botón: [❌ ELEGIR OTRO HORARIO]
   - Botón: [❌ CANCELAR]
□ Al confirmar:
   - POST /visit-confirmation/:token
   - Mostrar: "✅ Visita confirmada! Recibirás SMS confirmación"
   - Link: "Ir a inicio"
```

---

### TAREA 3.2: Actualizar /apply para mostrar resultado
```
Archivo: frontend/src/app/apply/page.tsx

ACTUALIZAR QualifiedScreen para:
□ Si CASO A (qualified + rooms):
   - Mostrar: "¡Bienvenido Daniel! Recibirás email con 5 horarios"
   - Botón: [VER MIS HORARIOS] (abre email simulado)
   - Contador: "Confirma tu visita en 7 días"

□ Si CASO B (qualified, NO rooms):
   - Mostrar: "¡Calificas! Pero sin disponibilidad ahora"
   - Botón: [NOTIFICARME] (guardar alerta)

□ Si CASO C (waitlist):
   - Mostrar: "Revisando tu perfil..."

□ Si CASO D (rejected):
   - Mostrar: "Lamentamos... nuestros espacios no se ajustan a tu perfil"
```

---

## 🟠 FASE 4: TESTING (Día 4-5)

### TAREA 4.1: Test CASO A (Qualified + Rooms)
```
Test: 1_caso_a_qualified_with_rooms.ts

SETUP:
□ Room "Sala C" en status = 'AVAILABLE'
□ 5 slots disponibles para Domingo 15

TEST STEPS:
□ POST /apply con datos de Daniel (score 70)
□ Assert: response.status = 'QUALIFIED'
□ Assert: response.slots.length = 5
□ Check email: Recibió email con horarios
□ Check email: Tiene link [AGENDAR VISITA]
□ GET /book/[token] → Página carga correctamente
□ POST /visit-confirmation → Confirma visita
□ Assert: prospects.status = 'VISIT_SCHEDULED'
□ Check SMS: Recibió confirmación
□ Check email admin: Notificado de nueva visita

PASS CRITERIA: ✅ Todos los pasos completados sin errores
```

---

### TAREA 4.2: Test CASO B (Qualified, NO Rooms)
```
Test: 2_caso_b_qualified_no_rooms.ts

SETUP:
□ TODAS las rooms en status = 'OCCUPIED'

TEST STEPS:
□ POST /apply con datos de Daniel (score 70)
□ Assert: response.status = 'WAITLIST'
□ Assert: response.slots.length = 0
□ Check email: Recibió email "Calificas pero no hay disponibilidad"
□ Assert: Email NO tiene tabla de horarios
□ Assert: Email SÍ tiene botón [NOTIFICARME]

PASS CRITERIA: ✅ Status es WAITLIST, NO ofrece horarios
```

---

### TAREA 4.3: Test CASO C (NO Califica)
```
Test: 3_caso_c_no_qualifies.ts

SETUP:
□ Prospecto con score bajo (ej: income bajo)

TEST STEPS:
□ POST /apply con datos de bajo ingreso (score 45)
□ Assert: response.status = 'WAITLIST'
□ Check email: Recibió email "Revisando tu perfil"
□ Assert: Email NO tiene horarios

PASS CRITERIA: ✅ Status es WAITLIST, mensaje suave
```

---

### TAREA 4.4: Test CASO D (Auto-Reject)
```
Test: 4_caso_d_auto_reject.ts

SETUP:
□ Prospecto con children = true

TEST STEPS:
□ POST /apply con children: true
□ Assert: response.status = 'REJECTED'
□ Check email: Recibió email de rechazo
□ Assert: Email dice "Nuestros espacios están diseñados para perfiles sin niños"

PASS CRITERIA: ✅ Auto-rejected, mensaje claro
```

---

### TAREA 4.5: Test Confirmación de Visita
```
Test: 5_visit_confirmation.ts

TEST STEPS:
□ Confimar visita con token válido
□ Assert: slot_bookings.status = 'CONFIRMED'
□ Assert: prospects.visit_confirmed_at = NOW()
□ Check SMS: Enviado
□ Check email: Enviado
□ Check email admin: Notificado

PASS CRITERIA: ✅ Visita confirmada, notificaciones enviadas
```

---

### TAREA 4.6: Test Cancelación de Visita
```
Test: 6_visit_cancellation.ts

TEST STEPS:
□ Prospecto cancela visita
□ Assert: slot_bookings.status = 'CANCELLED'
□ Assert: visit_slots.status = 'AVAILABLE' (vuelve disponible)
□ Check email: Prospecto recibe "Visita cancelada"
□ Assert: Email ofrece otros horarios

PASS CRITERIA: ✅ Slot liberado, prospecto notificado
```

---

## 🔵 FASE 5: DEPLOYMENT (Día 6)

### TAREA 5.1: Deploy Backend
```
□ Commit cambios en src/modules/crm/
□ Commit migrations 053_*
□ Git push
□ Railway auto-deploy
□ Verificar logs: Sin errores ✅
□ Test endpoints en producción
```

---

### TAREA 5.2: Deploy Frontend
```
□ Commit cambios en frontend/
□ Git push
□ Vercel/Railway auto-deploy
□ Verificar en lolocoliving.com:
   - /apply carga ✅
   - /book/[token] funciona ✅
   - Emails se ven bien (Resend test)
```

---

### TAREA 5.3: Verificación Final
```
□ Test CASO A end-to-end en PROD:
   - Aplicar → Confirmar → Visita
□ Verificar: Todos los emails llegaron
□ Verificar: Todos los SMS llegaron
□ Verificar: BD tiene datos correctos
□ Screenshot de cada paso

SIGN-OFF: ✅ Sistema 100% funcional
```

---

## 🧪 TESTING LOCAL (Día 3-4, en paralelo)

### Herramientas necesarias:
```
□ Postman collection para todos los endpoints
□ Test database con datos de prueba
□ Email catcher (Mailhog o similar)
□ SMS logger en console

PASOS:
1. npm test (Jest para backend)
2. npm run test:e2e (E2E tests)
3. Manual testing en local
4. Test en staging (si existe)
5. Deploy a PROD
```

---

## ✅ SIGN-OFF CHECKLIST

```
CÓDIGO:
□ POST /apply mejorado (4 casos)
□ 4 emails diferentes creados
□ Confirmación de visita endpoint
□ Cancelación de visita endpoint
□ No-show endpoint

BD:
□ Migrations 053 creadas
□ Campo confirmation_token en slot_bookings
□ Campos de timestamps en prospects

TESTS:
□ 6 test suites creadas
□ Todos los tests pasan ✅
□ 95%+ code coverage

FRONTEND:
□ /apply carga correctamente
□ /book/[token] funciona
□ Emails se ven bien

DEPLOYMENT:
□ Backend en producción ✅
□ Frontend en producción ✅
□ 0 errores en logs ✅

FINAL:
□ Usuario puede:
   - Aplicar y ver resultado
   - Si califica: elegir visita
   - Confirmar visita
   - Cancelar visita
□ Admin puede:
   - Ver aplicaciones con status
   - Marcar no-show
   - Ver visitas confirmadas
```

---

## 📊 MÉTRICAS DE ÉXITO

```
✅ 100% de los endpoints funcionando
✅ 100% de pruebas pasando
✅ 0 errores en producción
✅ End-to-end flow sin fricción
✅ Emails llegan dentro de 2 segundos
✅ SMS llega dentro de 5 segundos
✅ BD reflect correcta (status, timestamps)
```
