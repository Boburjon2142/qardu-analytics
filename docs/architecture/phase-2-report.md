# Phase 2 hisoboti — Identity + M01 (2026-12-15)

**Holat: Proposed.** Bu hisobot kod, testlar va hujjatlar holatini bayon qiladi. Phase 2 darvozasi (owner approval gate) **hali yopilmagan**: quyidagi §5 dagi ochiq qarorlar egasining tasdig'ini kutadi. Hisobotdagi hech bir gap TT v4.0 (hali rasmiy imzolanmagan) yoki production tayyorligini tasdiqlamaydi.

Manba: `docs/architecture/phase-2-plan.md` (milestone'lar, §3 majburiy negative testlar), branch `feat/org-change-requests` (PR #13), commitlar `c2526d9` (2.4), `550b2c2` (2.5).

## 1. Milestone holati

| # | Mazmun | Holat | Eslatma |
|---|---|---|---|
| 2.1 | Custom `User`, DB sessiya, CSRF, login throttle, append-only `AuditEvent` | Implemented, dev bazaga qo'llangan | |
| 2.2 | Effective-dated tashkiliy reyestr, read-only `/api/v1/org/` | Implemented, qo'llangan | Faqat sintetik demo ma'lumot |
| 2.3 | Muddatli `RoleAssignment`, `SupervisionScope`, ADMIN grant API, `apps.policy` | Implemented, qo'llangan | |
| 2.4 | `OrganizationChangeRequest`, tasdiq/rad/qaytarib olish, `effective_from` | Implemented; migratsiya 0003/0004 dev bazaga **2026-12-15 qo'llangan** | Kod PR #13 da, `main` ga hali kirmagan |
| 2.5 | Izolyatsiya/concurrency to'plami, Phase 2 hisoboti | Testlar implemented; bu hisobot yozildi | Egasi tasdig'i kutilmoqda |

## 2. Majburiy negative testlar (plan §3) va dalil

Natija: to'liq `pytest` — **514 o'tdi, 2 skip, 0 xato** (lokal test bazasi, 2026-12-15); `ruff check` va `ruff format --check` — pass. CI'da (GitHub Actions) bu commitlar uchun natija **tekshirilmagan**.

| # | Talab | Qamrov (asosiy fayllar) | Holat |
|---|---|---|---|
| 1 | Boshqa fakultet dekani unit detail/history ola olmaydi (404) | `access/tests/test_scope.py`, `test_isolation_matrix.py` (10 rol × 6 unit, kutilma qo'lda yozilgan) | Pass |
| 2 | Muddati o'tgan / boshlanmagan rol ishlamaydi | `test_scope.py`, `test_change_request_policy.py` | Pass |
| 3 | Tex. admin o'z taklifini tasdiqlay olmaydi (servis + DB CHECK) | `organization/tests/test_change_requests.py`, `test_change_request_policy.py` | Pass |
| 4 | Tex. admin o'ziga rol tayinlay olmaydi | `test_admin_api.py`, `test_constraints.py` (DB CHECK) | Pass |
| 5 | Prorektor scope'dan tashqarini ko'rmaydi | `test_scope.py`, `test_isolation_matrix.py` | Pass |
| 6 | Faolsizlantirilgan foydalanuvchi mavjud sessiya bilan ham kira olmaydi | `accounts/tests/test_auth.py`, `test_scope.py` | Pass |
| 7 | Anonim har qanday himoyalangan endpointda 401/403 | `test_isolation_inventory.py` — yo'llar URL konfiguratsiyasidan avtomatik topiladi (yangi endpoint o'zi qamrab olinadi) | Pass |
| 8 | Versiya muddatlari kesishmaydi (DB, to'g'ridan-to'g'ri INSERT) | `organization/tests/test_constraints.py` | Pass |
| 9 | `AuditEvent` UPDATE/DELETE rad etiladi (API va DB) | `audit/tests/test_immutability.py` (model + DB trigger), `test_isolation_inventory.py` (audit uchun API yo'q) | Pass |
| 10 | Parallel tasdiq/rad: faqat bittasi muvaffaqiyatli | `test_change_requests.py`, `test_isolation_concurrency.py` (6 poyga testi, 3 marta ketma-ket barqaror) | Pass |
| 11 | CSRF'siz POST rad etiladi; login throttle | `test_isolation_inventory.py` (har bir yozuvchi yo'l, sessiya haqiqiyligi oldindan tekshiriladi), `test_auth.py` | Pass |
| 12 | Javob va loglarda parol/token/sessiya yo'q | `test_auth.py` (login oqimi), `test_change_request_api.py` (decision note/payload) | **Qisman** — boshqa endpointlar loglari alohida tekshirilmagan |

2 ta skip: `org_structure_approver` hamma unitni ko'rgani uchun "yashirilgan unit mavjud bo'lmagan unit bilan bir xil javob beradi" testi unga qo'llanmaydi (ataylab).

## 3. 2.5 davomida topilgan va tuzatilgan xato

Bir xil kodli ikki `create` taklifi parallel tasdiqlanganda yutqazgan tomon xom `IntegrityError` olardi (API'da 500). Ma'lumot izchil qolardi (bitta unit). Tuzatish: `apps/api/apps/organization/change_requests.py` da unit yaratish savepoint ichida bajarilib, `ChangeConflict` (409) ga aylantirildi. Regressiya testi: `test_two_proposals_creating_the_same_unit_cannot_both_win`.

## 4. Mavjud tizim (faktlar)

- **Auth:** email login, DB sessiya, HttpOnly + SameSite=Lax cookie, `Secure` production'da, CSRF majburiy, login throttle 5/daq (hisob) va 30/daq (IP), bo'sh turish 30 daqiqa, mutlaq 12 soat.
- **API (`/api/v1/`):** `auth/*`, `org/units*` (faqat o'qish), `org/change-requests*`, `access/*` (ADMIN grantlar), `health`, `health/ready`, `version`.
- **Himoya qatlamlari:** servis qoidalari → DRF ruxsatlari → `apps.policy` (RBAC + organization scope) → DB CHECK/exclusion constraint/trigger (tarix va audit append-only).
- **Migratsiyalar:** accounts 0001, audit 0001–0002, core 0001, organization 0001–0004, access 0001–0002; hammasi dev bazaga qo'llangan.
- **Mavjud emas:** frontend login/ADMIN/PRIVATE UI (web hali mock), formalar/natijalar (Phase 3+), PUBLIC nashr, Docker, production deployment.

## 5. Ochiq masalalar va qarorlar (egasi tasdig'i kerak)

| ID | Masala | Holat |
|---|---|---|
| P2-2 | **Ikki DB roli (`owner` va `app`)** hali amalga oshirilmagan: runtime ham egasi roli bilan ishlaydi, ya'ni `REVOKE` uni cheklamaydi. Himoya hozir faqat trigger'larga tayanadi (egasi ularni o'chira oladi). Production oldidan majburiy. | Approved, **bajarilmagan** |
| P2-9…P2-15 | 2.3 da qabul qilingan taxminlar (prorektor scope, rol↔unit turi, breadcrumb, publisher, grant tarixi, bootstrap) | Proposed — tasdiq kutadi |
| P2-7 | Audit o'qish huquqi (rektor?) — Phase 2 da audit API yo'q | Unresolved |
| — | Ikki tex. admin o'zaro rol berishi (plan §7); oxirgi tex. adminni bekor qilish bloklanmagan | Egasi qarori |
| — | Yangi endpointlar (`change-requests`, `access/*`) uchun throttle qiymati belgilanmagan | OPEN |
| G6 | Parol (min 12), throttle, sessiya muddatlari | Proposed |
| — | MFA — Phase 2 oxirida qayta ko'rish ko'zda tutilgan | Qaror kerak |
| B1–B4 | Haqiqiy tashkiliy reyestr, tasdiqlovchi shaxs, rol nomlari va rol↔unit matritsasi | Unresolved (universitet) |
| — | #12: boshqa endpointlar loglarida sir yo'qligining to'liq tekshiruvi | Qisman |
| — | Concurrency testlari bitta mashinada (lokal PostgreSQL 16); yuk/ko'p-instansiya tekshiruvi o'tkazilmagan | Not run |
| — | Dev ma'lumot: faqat sintetik seed; real universitet ma'lumoti ishlatilmagan | — |

## 6. Phase 3 ga o'tish uchun shartlar

1. PR #13 ni ko'rib chiqish va `main` ga kiritish (egasi).
2. §5 dagi P2-9…P2-15 va throttle qiymatini tasdiqlash yoki o'zgartirish.
3. P2-2 (ikki DB roli) ni Phase 3 boshlanishidan oldin yoki Phase 3 ning birinchi milestone'i sifatida rejalashtirish — `ResultRevision` append-only talabi shunga tayanadi.
4. Frontend login sahifasi (kichik alohida milestone) — rejalashtirilgan, boshlanmagan.

**Tavsiya (Proposed):** Phase 3 dan oldin P2-2 ni bajarish, chunki Phase 3 natijalari (`approved` append-only) uchun trigger'dan tashqari DB darajasidagi cheklov kerak bo'ladi.
