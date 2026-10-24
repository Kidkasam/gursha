# Gursha: Dual Modular Monolith Architecture

> **Pattern:** Dual Modular Monolith (Monorepo Layout)  
> **Root Architecture:** Top-level split into `backend/` (Laravel 12, PHP 8.2+) and `frontend/` (React 19, Vite 6, Tailwind CSS 3)  
> **Backend Paradigm:** Domain-Driven Modular Monolith (Action-Domain-Responder + Clean Architecture)  
> **Frontend Paradigm:** Feature-Sliced Modular Monolith (Feature Modules + Shared UI Design System)  

---

## High-Level Monorepo Architecture

```
gursha/
│
├── backend/                       # BACKEND MODULAR MONOLITH (Laravel 12)
│   ├── app/
│   │   ├── Modules/               # Self-contained backend domain modules
│   │   │   ├── AuthIdentity/
│   │   │   ├── CampaignMedia/
│   │   │   ├── AntiCheatQuiz/
│   │   │   ├── LedgerWallet/
│   │   │   ├── PayoutDisbursement/
│   │   │   └── AnalyticsReporting/
│   │   ├── Shared/                # Cross-cutting kernel (Enums, Value Objects, Services)
│   │   ├── Http/                  # Middleware & Kernel
│   │   └── Providers/             # ModuleAutoloadServiceProvider
│   ├── database/                  # Migrations, seeders, factories, sqlite
│   ├── routes/                    # Route loaders (web.php, console.php)
│   └── composer.json
│
└── frontend/                      # FRONTEND MODULAR MONOLITH (React 19 + Vite 6)
    ├── src/
    │   ├── modules/               # Self-contained frontend feature modules
    │   │   ├── auth-identity/
    │   │   ├── campaign-media/
    │   │   ├── anti-cheat-quiz/
    │   │   ├── ledger-wallet/
    │   │   ├── payout-disbursement/
    │   │   └── analytics-reporting/
    │   ├── shared/                # Dumb UI elements, global hooks, layouts, utils
    │   ├── App.jsx                # Client application root & router
    │   └── main.jsx               # React DOM entry point
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## 1-to-1 Module Parity Matrix

| Domain | Backend Module (`backend/app/Modules/`) | Frontend Module (`frontend/src/modules/`) | Responsibility |
|:---|:---|:---|:---|
| **Identity & Access** | `AuthIdentity/` | `auth-identity/` | Phone OTP, demographic profiles, device fingerprinting |
| **Ads & Media Delivery** | `CampaignMedia/` | `campaign-media/` | Campaign feed, CPV budgets, Cloudflare CDN signed video tokens |
| **Attention Verification**| `AntiCheatQuiz/` | `anti-cheat-quiz/` | Anti-scrub player, 15s timed attention quiz, market research surveys |
| **Financial Ledger** | `LedgerWallet/` | `ledger-wallet/` | Immutable double-entry ledger, balance locks, overdraft protection |
| **Disbursement & Payouts**| `PayoutDisbursement/`| `payout-disbursement/` | 100 ETB cashout gate, Telebirr, CBE Birr, Airtime queues |
| **Intelligence & Admin** | `AnalyticsReporting/`| `analytics-reporting/` | Brand recall %, sentiment breakdown, platform margin reporting |

---

## Boundary & Import Rules

1. **Public Barrel Export (`index.js`):** All module cross-imports must go through `@/modules/{module-name}`. No deep imports are permitted.
2. **Dumb Shared UI:** Components in `frontend/src/shared/ui` accept only primitives and standard callbacks.
3. **Domain Logic in Hooks:** Calculations and state machines reside in module custom hooks.
4. **Thin ADR Controllers:** Backend controllers invoke single-purpose Actions with Form Requests and DTOs.
