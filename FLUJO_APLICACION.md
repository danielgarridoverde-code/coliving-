# FLUJO DE APLICACIÓN — LoLô Co-Living

## RESUMEN

Cada aplicación tiene UN SCORE (0-100) que determina su ESTADO y NOTIFICACIONES.

---

## 1️⃣ SCORING AUTOMÁTICO

| Condición | Score | Estado | Acción |
|-----------|-------|--------|--------|
| Has `children` | 0 | **DESCARTADO** | Auto-rechazar |
| Has `pets` | 0 | **DESCARTADO** | Auto-rechazar |
| Smoker | 0 | **DESCARTADO** | Auto-rechazar |
| Fraud detected | 0 | **DESCARTADO** | Auto-rechazar |
| Score < 65 | 10-64 | **LISTA DE ESPERA** | Registrar perfil, contactar después |
| Score ≥ 65 | 65-100 | **CALIFICADO** | Ofrecer visita inmediato |

---

## 2️⃣ NOTIFICACIÓN AL ADMIN

**Recibe:** Email + SMS (siempre)

| Estado | Asunto | Contenido | Acción |
|--------|--------|-----------|--------|
| DESCARTADO | ❌ Nueva solicitud rechazada | Score 0, Razón (CHILDREN/PETS/SMOKER/FRAUD) | Archivar |
| LISTA DE ESPERA | ⏳ Nueva aplicación — Lista de espera | Score 45/100, Revisar cuando haya disponibilidad | Seguimiento futuro |
| **CALIFICADO** | ✅ **Nueva aplicación — OFRECER VISITA** | **Score 90/100, nombre, empleador, ingreso** | **ASIGNAR VISITA INMEDIATO** |

---

## 3️⃣ NOTIFICACIÓN AL APLICANTE

**Recibe:** Email (siempre)

### DESCARTADO
```
Asunto: Recibimos tu solicitud — LoLô Co-Living

Cuerpo:
"Hola [nombre],

Recibimos tu solicitud y la revisamos cuidadosamente. 
En este momento, nuestros espacios están diseñados para 
perfiles sin [CHILDREN/PETS/SMOKING] para mantener la 
armonía de la comunidad.

Te deseamos mucho éxito en tu búsqueda de hogar.

—El equipo de LoLô"
```

### LISTA DE ESPERA
```
Asunto: Recibimos tu solicitud — LoLô Co-Living

Cuerpo:
"Hola [nombre],

Recibimos tu solicitud y la estamos revisando. 
Tu perfil tiene puntuación de [SCORE]/100. 

En este momento no tenemos habitaciones disponibles, 
pero hemos registrado tu perfil y te contactaremos 
cuando tengamos opciones que encajen contigo.

—El equipo de LoLô"
```

### ✅ CALIFICADO
```
Asunto: ¡Bienvenido! Tus opciones de visita — LoLô Co-Living

Cuerpo:
"Hola [nombre],

¡Excelentes noticias! Tu perfil encaja perfectamente 
con LoLô Co-Living. Tu compatibilidad: [SCORE]/100 ✅

Aquí están los horarios disponibles para visitar el espacio:

[LISTA DE HORARIOS]
  - Domingo, 12 Jul — 10:00 AM (Sala C)
  - Domingo, 12 Jul — 14:00 PM (Sala C)
  - Martes, 14 Jul — 09:00 AM (Sala C)
  [etc...]

Responde a este email indicando cuál prefieres 
y confirmaremos tu visita.

—El equipo de LoLô"
```

---

## 4️⃣ NOTIFICACIÓN DESPUÉS DE AGENDAR VISITA

**ADMIN RECIBE:**
```
Asunto: ✅ Nueva visita agendada — Daniel Garrido

"Daniel Garrido (Score 90/100) agendó visita:
📅 Domingo, 12 de Julio
🕐 10:00 AM — 10:40 AM
🏠 Sala C

Email: daniel.garrido.verde@gmail.com
Tel: +1 6159831991"
```

**APLICANTE RECIBE:**
```
Asunto: Visita confirmada — LoLô Co-Living

"Hola Daniel,

Tu visita está confirmada:

📅 Domingo, 12 de Julio de 2026
🕐 10:00 AM — 10:40 AM  
🏠 Sala C · 116 Raspberry Lane, Smyrna, TN 37167

Nos vemos pronto,
—El equipo de LoLô"
```

---

## 5️⃣ TABLA RESUMEN RÁPIDA

```
SCORE       → ESTADO          → EMAIL ADMIN              → EMAIL APLICANTE
────────────────────────────────────────────────────────────────────
0 (Fraud)   → DESCARTADO      → "Rechazada - FRAUD"      → "Perfil no encaja"
0 (Children)→ DESCARTADO      → "Rechazada - CHILDREN"   → "Perfil no encaja"
10-64       → LISTA ESPERA    → "Espera - Score 45/100"  → "Revisando tu perfil"
90          → ✅ CALIFICADO   → "✅ OFRECER VISITA"       → "✅ Opciones de visita"
```

---

## 🔴 PROBLEMA ACTUAL

Daniel Garrido recibió **dos emails conflictivos:**
1. ✅ Admin: "CALIFICADO 90/100 — Ofrecer visita" ← CORRECTO
2. ❌ Aplicante: "Perfil no encaja" ← INCORRECTO

**Causa:** El aplicante debería recibir email CALIFICADO con horarios disponibles, NO email de rechazo.

**Solución:** Revisar que:
- Score 90 ≥ 65 → Es CALIFICADO
- Si CALIFICADO y hay slots → Enviar email con HORARIOS
- Si CALIFICADO y NO hay slots → Enviar email "Registrado, contactaremos"
- NUNCA enviar email de rechazo si score ≥ 65

---

## 6️⃣ FLUJO COMPLETO (FASE 2: VISITA)

### APLICANTE ELIGE HORARIO

El aplicante responde al email con el horario que prefiere.

**ADMIN RECIBE:**
```
Asunto: ✅ Nueva visita agendada — Daniel Garrido

Daniel Garrido (Score 90/100) eligió:
📅 Domingo, 12 de Julio de 2026
🕐 10:00 AM — 10:40 AM
🏠 Sala C

Contacto: daniel.garrido.verde@gmail.com
Tel: +1 6159831991

[BOTÓN] Ver perfil completo
```

**APLICANTE RECIBE:**
```
Asunto: ✅ Visita confirmada — LoLô Co-Living

¡Perfecto, Daniel!

Tu visita está confirmada:

📅 Domingo, 12 de Julio de 2026
🕐 10:00 AM — 10:40 AM
🏠 Sala C · 116 Raspberry Lane, Smyrna, TN 37167

Nos vemos pronto 🏡

—El equipo de LoLô
```

---

### 24 HORAS ANTES DE LA VISITA

**APLICANTE RECIBE:** SMS + Email
```
SMS: "Daniel, tu visita a LoLô es MAÑANA a las 10:00 AM. 
Dirección: 116 Raspberry Lane, Smyrna, TN. 
¿Alguna pregunta? Escríbenos"

Email: "Recordatorio de tu visita — Mañana 10:00 AM"
```

---

## 7️⃣ FLUJO COMPLETO (FASE 3: POST-VISITA)

### DESPUÉS DE LA VISITA

**ADMIN REVISA AL APLICANTE EN PERSONA**
- ¿Comportamiento adecuado?
- ¿Interés en la propiedad?
- ¿Capacidad de pago confirmada?

**ADMIN ELIGE ACCIÓN:**

| Decisión | Admin Action | Email al Aplicante | Email al Admin (Log) |
|----------|--------------|-------------------|-------------------|
| ✅ APROBAR | Click "Approve" | "¡Bienvenido! Te ofrecemos..." + lease terms | "APROBADO: Enviar contrato" |
| ❌ RECHAZAR | Click "Reject" | "Gracias por visitarnos..." | "RECHAZADO: Motivo [...]" |
| ❓ REQUIERE INFO | Click "Request Info" | "Necesitamos aclarar..." | "PENDIENTE: Enviado follow-up" |

---

## 8️⃣ FLUJO COMPLETO (FINAL)

```
┌─────────────────────────────────────────────────┐
│ APLICANTE COMPLETA FORMULARIO                    │
└──────────────────┬──────────────────────────────┘
                   ↓
        🔍 SCORING (auto-reject, espera, calificado)
                   ↓
      [Email ADMIN] + [Email APLICANTE]
                   ↓
        📧 Aplicante ve HORARIOS DISPONIBLES
                   ↓
        Aplicante ELIGE HORARIO y responde
                   ↓
      [Email ADMIN: "Visita agendada"]
      [Email APLICANTE: "Visita confirmada"]
                   ↓
        24h antes → SMS + Email RECORDATORIO
                   ↓
        ✅ VISITA EN PERSONA (Sala C)
                   ↓
        Admin REVISA: ¿Comportamiento? ¿Interés? ¿Solvencia?
                   ↓
        ┌─────────┼──────────┐
        ↓         ↓          ↓
    ✅APROBAR  ❌RECHAZAR  ❓INFO ADICIONAL
        │         │          │
        ↓         ↓          ↓
    [Email]   [Email]    [Email]
    "Lease    "Gracias"   "Aclarar"
    Terms"    
        │         │          │
        ↓         ↓          ↓
    [Contrato][Archivo]  [Follow-up]
    [Firma]   [Cerrar]    [Esperar]
        │
        ↓
    ✅ RESIDENTE NUEVO
```

---

## ✅ CHECKLIST COMPLETO

- [x] Scoring automático (children, pets, smoker → reject)
- [x] Score < 65 → Lista de espera
- [x] Score ≥ 65 → Calificado + horarios
- [x] Fraud detection → Auto-reject
- [x] Email diferenciados por estado
- [x] Admin ve aplicaciones con scores
- [x] Aplicante elige horario
- [x] Confirmación de visita (ambos)
- [x] Recordatorio 24h antes
- [ ] **FALTA: Decision post-visita en admin (Approve/Reject/Request Info)**
- [ ] **FALTA: Envío automático de contrato si APROBADO**
- [ ] **FALTA: SMS/Email de bienvenida post-aprobación**
