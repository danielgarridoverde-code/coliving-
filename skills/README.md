# COLIVING Skills

8 skills, mapped to the bounded contexts from the Domain Model. Start with `coliving-orchestrator` to route any task to the right skill.

| Skill | Domains | Status |
|---|---|---|
| [coliving-orchestrator](coliving-orchestrator/SKILL.md) | routing/meta | — |
| [coliving-schema](coliving-schema/SKILL.md) | DB migrations (all) | 47 tables shipped (001-008) |
| [coliving-leasing](coliving-leasing/SKILL.md) | D4 Leasing, D5 Residency | leasing reference-complete; residency stub |
| [coliving-finance](coliving-finance/SKILL.md) | D6 Finance (ops+investment), D16 Intelligence | listener reference-complete; rest stub |
| [coliving-crm-vacancy](coliving-crm-vacancy/SKILL.md) | D3 CRM, D12 Vacancy | stub |
| [coliving-operations](coliving-operations/SKILL.md) | D7 Compliance, D8 Shared Resources, D9 Operations, D10 Visits | stub |
| [coliving-notifications-audit](coliving-notifications-audit/SKILL.md) | D11 Notifications, D13 Audit/Files | audit reference-complete; notifications stub |
| [coliving-api](coliving-api/SKILL.md) | cross-cutting conventions | use alongside any domain skill |
