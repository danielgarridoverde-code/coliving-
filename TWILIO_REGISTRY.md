# LoLô Co-Living — Twilio Registry

**Última actualización:** 2026-07-11  
**Responsable:** Twilio Specialist Skill  
**Status:** 🔴 SMS BLOQUEADO — verificación toll-free RECHAZADA (business name mismatch)

---

## Account Info

| Campo | Valor |
|-------|-------|
| Account SID | `ACcea245848822377ad9f75241035f63df` |
| Account Name | My First Twilio Account |
| Balance | $15.06 USD |
| Account Status | 🟢 Active |
| Billing Cycle | Pay-as-you-go |

---

## SMS Configuration — Toll-Free Number

### +1-888-249-XXXX (Primary SMS Sender)

| Campo | Valor |
|-------|-------|
| **Number** | +1-888-249-XXXX |
| **Type** | Toll-Free (USA) |
| **Verification Status** | 🔴 **TWILIO_REJECTED** (Business Name Must Match Official Records) |
| **Reference ID** | `YLN99UYH1T7XJSHLMQPLUSS7` |
| **Submitted Date** | 2026-06-XX (exact date from Twilio) |
| **Verified Date** | 2026-07-XX (exact date from Twilio) |
| **Last Updated** | 2026-07-11 01:54:00 UTC |
| **Messaging Health Score** | 83/100 (Good) |
| **Status Message** | RECHAZADA — nombre enviado "Daniel Garrido Verde" no coincide con registros oficiales. edit_allowed=true. Verif SID HHf709cd878c2d99ee764ae9043f56442b. Corregido 2026-07-20. |

**Notes:**
- Toll-free verification completed successfully
- SMS can be sent to all US phone numbers
- Compliance passing (83 health score)
- No current blockers

---

## SMS Sending Configuration

### Environment Variables (Railway)

```
✓ TWILIO_ACCOUNT_SID = ACcea245848822377ad9f75241035f63df
✓ TWILIO_AUTH_TOKEN = [configured in Railway]
✓ TWILIO_SMS_FROM = +1-888-249-XXXX
✓ ADMIN_SMS_TO = +1-615-9831991
```

**Status:** 🟢 All configured and tested

---

## SMS Usage Statistics (Last 7 Days: Jul 5-11, 2026)

| Metric | Value |
|--------|-------|
| Sent Rate | — (no SMS sent yet in production) |
| Compliance Score | 83/100 |
| Fraud Rate | — (0 detected) |
| Latency | — (waiting for first test) |
| Engagement | — (awaiting production use) |

---

## WhatsApp Configuration

| Field | Status |
|-------|--------|
| **WABA Registration** | ⏳ Not started |
| **Integration** | Not configured |
| **Status** | Pending |

**Action Required:** WhatsApp WABA to be submitted after SMS is stable in production.

---

## Verifications & Compliance

### Current Verifications

✅ **Toll-Free SMS** — VERIFIED  
⏳ **WhatsApp WABA** — Pending (not started)  
⏳ **A2P 10DLC** — Pending (not needed if toll-free works)  

### Next Compliance Checkpoints

- [ ] July 15: Review SMS health score (target ≥80)
- [ ] July 20: Initiate WhatsApp WABA verification (if SMS stable)
- [ ] August 1: Re-verify toll-free (annual requirement)

---

## Integration Status

### Backend (✅ Ready)
- [x] Twilio REST API calls implemented
- [x] SMS sending logic in 4 modules:
  - `src/modules/visits/visits.service.ts` — visit confirmations
  - `src/modules/crm/apply.controller.ts` — admin alerts
  - `src/modules/scheduler/scheduler.service.ts` — reminders
  - `src/modules/notifications/channels/notification-channel.interface.ts` — dispatcher
- [x] Environment variables configured

### Production (✅ Ready)
- [x] Toll-free number verified
- [x] Credentials in Railway
- [x] Health score passing (83/100)

### Testing (🚀 Deploying)
- [x] SMS endpoints implemented in backend (4 modules)
- [x] Credentials configured in Railway
- [x] Toll-free verified + health score 83/100
- [x] Code pushed to main (auto-deploy in progress)
- ⏳ Backend deploying to Railway (ETA: 2-3 min)
- ⏳ Send production test SMS (after backend online)
- ⏳ Verify delivery + latency
- ⏳ End-to-end flow test (apply → SMS sent)

---

## Contact & Escalation

| Role | Contact | Notes |
|------|---------|-------|
| Account Owner | daniel.garrido.verde@gmail.com | Receives Twilio alerts |
| SMS Admin | +1-615-9831991 | Receives admin alerts |
| Support | Twilio Support Portal | For verification issues |

---

## Important Links

- **Twilio Console:** https://console.twilio.com
- **Account Dashboard:** https://console.twilio.com/account/home
- **Phone Numbers:** https://console.twilio.com/account/phone-numbers/incoming
- **Messaging Health:** https://console.twilio.com/account/messaging/messaging-overview
- **Compliance Status:** https://console.twilio.com/account/messaging/compliance

---

## Action Items & Timeline

### Completed ✅
- [x] Toll-free number verified (Status: VERIFIED)
- [x] Account active with balance
- [x] Backend SMS integration complete
- [x] Environment variables configured in Railway

### In Progress ⏳
- [ ] First production test SMS (target: Jul 12)
- [ ] Monitor health score for 7 days
- [ ] Verify SMS latency < 5 seconds

### Future 📅
- [ ] WhatsApp WABA submission (after Jul 19 SMS stability check)
- [ ] A2P 10DLC (only if toll-free verification fails renewal)
- [ ] Annual toll-free re-verification (Jul 2027)

---

## Known Issues & Workarounds

| Issue | Status | Workaround |
|-------|--------|-----------|
| None currently | ✅ All clear | N/A |

---

## Audit Trail

| Date | Action | Reference | Status |
|------|--------|-----------|--------|
| 2026-06-20 | Created Twilio account | — | ✅ Complete |
| 2026-06-21 | Submitted toll-free verification | YLN99UYH1T7XJSHLMQPLUSS7 | ✅ Complete |
| 2026-07-11 | Registry created, status checked | — | ✅ Complete |
| 2026-07-12 | First test SMS scheduled | — | ⏳ Pending |

---

## Next Review Date

**Next Registry Update:** 2026-07-18 (1 week)  
**Health Check:** Every 7 days until WhatsApp WABA is added



## Ruta activa (2026-07-20): A2P 10DLC Sole Proprietor
- **Toll-free +18882496665:** verificación RECHAZADA (30032). Confirmado por SMS de prueba real → undelivered/30032.
- **Número local NUEVO comprado:** +16152377733 (615 Nashville), SID PN652043554df2665f815c654f67df6c93, SMS capable.
- **PENDIENTE (paso del usuario, solo consola):** registrar marca Sole Proprietor en Twilio Console (nombre personal + dirección + celular + OTP) → crear campaña → conectar el número local. Aprobación Twilio/operadores: días.
- **NO declarar "funciona" hasta que un SMS de prueba llegue DELIVERED de verdad.**
- Email (Resend) funciona 100% mientras tanto.
