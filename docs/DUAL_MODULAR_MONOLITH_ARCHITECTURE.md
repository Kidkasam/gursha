# Dual Modular Monolith Architecture: Full Frontend & Backend Specification

> **Pattern:** Dual Modular Monolith (Monorepo Layout)  
> **Root Architecture:** Top-level split into `backend/` and `frontend/` under a unified application root  
> **Backend Paradigm:** Domain-Driven Modular Monolith (Action-Domain-Responder + Clean Architecture)  
> **Frontend Paradigm:** Feature-Sliced Modular Monolith (Feature Modules + Shared UI Design System)  
> **Stack:** Laravel 12 (PHP 8.2+), React 19, Inertia.js v2 / Vite 6, Tailwind CSS 3  

---

## Table of Contents

- [1. High-Level Monorepo Architecture](#1-high-level-monorepo-architecture)
- [2. 1-to-1 Backend & Frontend Module Parity Matrix](#2-1-to-1-backend--frontend-module-parity-matrix)
- [3. Frontend Module Anatomy (Self-Contained Slices)](#3-frontend-module-anatomy-self-contained-slices)
- [4. Complete Directory Blueprint](#4-complete-directory-blueprint)
  - [4.1 Backend Directory Tree](#41-backend-directory-tree)
  - [4.2 Frontend Directory Tree](#42-frontend-directory-tree)
- [5. Frontend Module Communication & Boundary Rules](#5-frontend-module-communication--boundary-rules)
- [6. Code Contracts: Cross-Module Interactions](#6-code-contracts-cross-module-interactions)

---

## 1. High-Level Monorepo Architecture

```
[app-name]/
│
├── backend/                       # BACKEND MODULAR MONOLITH (Laravel)
│   ├── app/
│   │   ├── Modules/               # Self-contained backend domain modules
│   │   │   ├── AuthIdentity/
│   │   │   ├── CampaignMedia/
│   │   │   ├── AntiCheatQuiz/
│   │   │   ├── LedgerWallet/
│   │   │   ├── PayoutDisbursement/
│   │   │   └── AnalyticsReporting/
│   │   └── Shared/                # Cross-cutting kernel (Enums, Value Objects)
│   ├── database/                  # Migrations, seeders, factories
│   ├── routes/                    # Route loaders
│   └── composer.json
│
└── frontend/                      # FRONTEND MODULAR MONOLITH (React)
    ├── src/
    │   ├── modules/               # Self-contained frontend feature modules
    │   │   ├── auth-identity/
    │   │   ├── campaign-media/
    │   │   ├── anti-cheat-quiz/
    │   │   ├── ledger-wallet/
    │   │   ├── payout-disbursement/
    │   │   └── analytics-reporting/
    │   ├── shared/                # Design system atoms, global hooks, layouts
    │   ├── App.jsx                # Client application root & router
    │   └── main.jsx               # React DOM entry point
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## 2. 1-to-1 Backend & Frontend Module Parity Matrix

Every domain feature has an identical boundary on both sides of the stack:

| Domain | Backend Module (`backend/app/Modules/`) | Frontend Module (`frontend/src/modules/`) | Core Responsibility |
|:---|:---|:---|:---|
| **Identity & Access** | `AuthIdentity/` | `auth-identity/` | Phone OTP, Argon2id auth, demographics, device fingerprinting |
| **Ads & Media Delivery** | `CampaignMedia/` | `campaign-media/` | Campaign feed, CPV budgets, Cloudflare CDN signed video tokens |
| **Attention Verification** | `AntiCheatQuiz/` | `anti-cheat-quiz/` | Locked anti-scrub player, 15s timed quiz, market research surveys |
| **Financial Ledger** | `LedgerWallet/` | `ledger-wallet/` | Immutable double-entry ledger, balance locks, overdraft protection |
| **Disbursement & Payouts**| `PayoutDisbursement/` | `payout-disbursement/` | 100 ETB cashout gate, Telebirr, CBE Birr, Airtime queues |
| **Intelligence & Admin** | `AnalyticsReporting/` | `analytics-reporting/` | Brand recall %, sentiment pie charts, platform margins, CSV export |

---

## 3. Frontend Module Anatomy (Self-Contained Slices)

To prevent frontend code from becoming a bloated, unmaintainable mess, every module in `frontend/src/modules/{module-name}/` follows a strict internal structure:

```
frontend/src/modules/{module-name}/
├── components/          # UI components private to this module
├── pages/               # Full-screen views / pages owned by this domain
├── hooks/               # Custom React hooks (state & business logic)
├── api/                 # API calls & Axios endpoints specific to this module
├── types/ (or dtos/)    # TypeScript interfaces / DTOs matching backend models
├── store/ (optional)    # Feature-scoped state management (Zustand / Context)
└── index.js             # ═══ PUBLIC CONTRACT ═══ (Only what this exports is importable by other modules)
```

---

## 4. Complete Directory Blueprint

### 4.1 Backend Directory Tree

```
backend/
├── app/
│   ├── Modules/
│   │   ├── AuthIdentity/
│   │   │   ├── Actions/                         # Single-responsibility business use cases
│   │   │   │   ├── AuthenticateUserAction.php
│   │   │   │   ├── RegisterViewerAction.php
│   │   │   │   ├── UpdateDemographicsAction.php
│   │   │   │   ├── VerifyDeviceFingerprintAction.php
│   │   │   │   └── SendPhoneOtpAction.php
│   │   │   ├── Controllers/                     # Thin controllers invoking Actions
│   │   │   │   ├── LoginController.php
│   │   │   │   ├── RegisterController.php
│   │   │   │   ├── ProfileDemographicsController.php
│   │   │   │   └── PhoneOtpController.php
│   │   │   ├── Requests/                        # Form Requests for input validation
│   │   │   │   ├── LoginRequest.php
│   │   │   │   ├── RegisterRequest.php
│   │   │   │   └── UpdateDemographicsRequest.php
│   │   │   ├── Resources/                       # API JSON Transformers
│   │   │   │   ├── UserResource.php
│   │   │   │   └── DemographicProfileResource.php
│   │   │   ├── Contracts/                       # Public API exposed to other modules
│   │   │   │   └── UserTargetingInterface.php
│   │   │   ├── DTOs/
│   │   │   │   └── UserDemographicDTO.php
│   │   │   ├── Models/
│   │   │   │   └── User.php
│   │   │   ├── Events/
│   │   │   │   └── UserRegisteredEvent.php
│   │   │   ├── Routes/
│   │   │   │   ├── web.php
│   │   │   │   └── api.php
│   │   │   ├── Database/
│   │   │   │   └── Migrations/0001_01_01_000000_create_users_table.php
│   │   │   └── AuthIdentityServiceProvider.php
│   │   │
│   │   ├── CampaignMedia/
│   │   │   ├── Actions/
│   │   │   │   ├── FetchEligibleCampaignsAction.php
│   │   │   │   ├── CreateCampaignAction.php
│   │   │   │   ├── DeductCampaignBudgetAction.php
│   │   │   │   ├── GenerateSignedVideoTokenAction.php
│   │   │   │   └── TopUpCampaignBudgetAction.php
│   │   │   ├── Controllers/
│   │   │   │   ├── CampaignFeedController.php
│   │   │   │   ├── CampaignManagementController.php
│   │   │   │   └── VideoPlaybackTokenController.php
│   │   │   ├── Requests/
│   │   │   ├── Resources/
│   │   │   ├── Contracts/
│   │   │   │   └── CampaignBudgetInterface.php
│   │   │   ├── DTOs/
│   │   │   ├── Models/
│   │   │   │   └── Campaign.php
│   │   │   └── CampaignMediaServiceProvider.php
│   │   │
│   │   ├── AntiCheatQuiz/
│   │   │   ├── Actions/
│   │   │   │   ├── InitiatePlaybackSessionAction.php
│   │   │   │   ├── ValidateAntiScrubTelemetryAction.php
│   │   │   │   ├── GradeQuizAnswersAction.php
│   │   │   │   ├── RecordSurveyResponseAction.php
│   │   │   │   └── VerifyAndRewardSessionAction.php
│   │   │   ├── Controllers/
│   │   │   │   ├── PlaybackSessionController.php
│   │   │   │   └── QuizVerificationController.php
│   │   │   ├── Requests/
│   │   │   ├── Resources/
│   │   │   ├── Contracts/
│   │   │   │   └── VerificationEngineInterface.php
│   │   │   ├── Models/
│   │   │   │   ├── Question.php
│   │   │   │   ├── AdInteraction.php
│   │   │   │   └── SurveyResponse.php
│   │   │   ├── Events/
│   │   │   │   └── AdVerifiedSuccessfully.php
│   │   │   └── AntiCheatQuizServiceProvider.php
│   │   │
│   │   ├── LedgerWallet/
│   │   │   ├── Actions/
│   │   │   │   ├── CreditWalletRewardAction.php
│   │   │   │   ├── DebitWalletForWithdrawalAction.php
│   │   │   │   └── CalculateAvailableBalanceAction.php
│   │   │   ├── Controllers/
│   │   │   │   └── WalletOverviewController.php
│   │   │   ├── Contracts/
│   │   │   │   └── WalletBalanceInterface.php
│   │   │   ├── DTOs/
│   │   │   │   ├── LedgerTransactionDTO.php
│   │   │   │   └── WalletBalanceDTO.php
│   │   │   ├── Models/
│   │   │   │   └── WalletLedger.php
│   │   │   └── LedgerWalletServiceProvider.php
│   │   │
│   │   ├── PayoutDisbursement/
│   │   │   ├── Actions/
│   │   │   │   ├── RequestWithdrawalAction.php
│   │   │   │   ├── DisburseTelebirrPayoutAction.php
│   │   │   │   ├── DisburseCbeBirrPayoutAction.php
│   │   │   │   ├── DisburseAirtimePayoutAction.php
│   │   │   │   └── ProcessDailyPayoutBatchAction.php
│   │   │   ├── Controllers/
│   │   │   │   ├── WithdrawalRequestController.php
│   │   │   │   └── AdminPayoutApprovalController.php
│   │   │   ├── Adapters/
│   │   │   │   ├── ChapaPayoutAdapter.php
│   │   │   │   ├── SantimPayAdapter.php
│   │   │   │   └── BulkAirtimeAdapter.php
│   │   │   ├── Models/
│   │   │   │   └── WithdrawalRequest.php
│   │   │   └── PayoutDisbursementServiceProvider.php
│   │   │
│   │   └── AnalyticsReporting/
│   │       ├── Actions/
│   │       │   ├── CalculateBrandRecallRateAction.php
│   │       │   ├── AggregateSurveySentimentAction.php
│   │       │   ├── CompilePlatformFinancialsAction.php
│   │       │   └── ExportOptInLeadsCsvAction.php
│   │       ├── Controllers/
│   │       │   ├── AdvertiserAnalyticsController.php
│   │       │   ├── AdminDashboardController.php
│   │       │   └── LeadsExportController.php
│   │       └── AnalyticsReportingServiceProvider.php
│   │
│   ├── Shared/
│   │   ├── Enums/
│   │   │   ├── UserRole.php
│   │   │   ├── CampaignStatus.php
│   │   │   ├── LedgerEntryType.php
│   │   │   ├── PayoutMethod.php
│   │   │   └── WithdrawalStatus.php
│   │   ├── ValueObjects/
│   │   │   ├── Money.php
│   │   │   └── PhoneNumber.php
│   │   └── Services/
│   │       └── CdnTokenSigner.php
│   │
│   ├── Http/
│   │   ├── Middleware/
│   │   │   ├── HandleInertiaRequests.php
│   │   │   ├── EnforceDailyAdCap.php
│   │   │   └── VerifyDeviceFingerprint.php
│   │   └── Kernel.php
│   │
│   └── Providers/
│       ├── AppServiceProvider.php
│       └── ModuleAutoloadServiceProvider.php
│
├── database/
│   ├── database.sqlite
│   ├── migrations/
│   └── seeders/
├── routes/
│   ├── web.php
│   └── console.php
└── composer.json
```

---

### 4.2 Frontend Directory Tree

```
frontend/
├── src/
│   ├── modules/
│   │   ├── auth-identity/
│   │   │   ├── components/
│   │   │   │   ├── LoginForm.jsx
│   │   │   │   ├── RegisterForm.jsx
│   │   │   │   ├── PhoneOtpInput.jsx
│   │   │   │   └── DemographicsForm.jsx
│   │   │   ├── pages/
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   ├── RegisterPage.jsx
│   │   │   │   └── ProfileSettingsPage.jsx
│   │   │   ├── hooks/
│   │   │   │   ├── useAuth.js
│   │   │   │   └── useDeviceFingerprint.js
│   │   │   ├── api/
│   │   │   │   └── authApi.js
│   │   │   └── index.js
│   │   │
│   │   ├── campaign-media/
│   │   │   ├── components/
│   │   │   │   ├── CampaignCard.jsx
│   │   │   │   ├── CampaignFeedList.jsx
│   │   │   │   └── CampaignCreateModal.jsx
│   │   │   ├── pages/
│   │   │   │   └── FeedPage.jsx
│   │   │   ├── hooks/
│   │   │   │   └── useCampaignFeed.js
│   │   │   ├── api/
│   │   │   │   └── campaignApi.js
│   │   │   └── index.js
│   │   │
│   │   ├── anti-cheat-quiz/
│   │   │   ├── components/
│   │   │   │   ├── AntiScrubPlayer.jsx
│   │   │   │   ├── TimedQuizModal.jsx
│   │   │   │   ├── MarketSurveyStep.jsx
│   │   │   │   └── RewardCelebration.jsx
│   │   │   ├── hooks/
│   │   │   │   ├── useVisibilityDetector.js
│   │   │   │   ├── useCountdownTimer.js
│   │   │   │   └── useVerificationSession.js
│   │   │   ├── api/
│   │   │   │   └── verificationApi.js
│   │   │   └── index.js
│   │   │
│   │   ├── ledger-wallet/
│   │   │   ├── components/
│   │   │   │   ├── WalletBalanceCard.jsx
│   │   │   │   ├── LedgerHistoryTable.jsx
│   │   │   │   └── LiveBalanceBadge.jsx
│   │   │   ├── pages/
│   │   │   │   └── WalletPage.jsx
│   │   │   ├── hooks/
│   │   │   │   └── useWallet.js
│   │   │   ├── api/
│   │   │   │   └── walletApi.js
│   │   │   └── index.js
│   │   │
│   │   ├── payout-disbursement/
│   │   │   ├── components/
│   │   │   │   ├── CashoutModal.jsx
│   │   │   │   ├── PayoutStatusBadge.jsx
│   │   │   │   └── AdminPayoutQueueTable.jsx
│   │   │   ├── hooks/
│   │   │   │   └── usePayoutRequest.js
│   │   │   ├── api/
│   │   │   │   └── payoutApi.js
│   │   │   └── index.js
│   │   │
│   │   └── analytics-reporting/
│   │       ├── components/
│   │       │   ├── BrandRecallBarChart.jsx
│   │       │   ├── SurveySentimentPie.jsx
│   │       │   ├── DemographicsMap.jsx
│   │       │   ├── AntifraudStatsCard.jsx
│   │       │   └── CsvExportButton.jsx
│   │       ├── pages/
│   │       │   ├── AdvertiserDashboard.jsx
│   │       │   └── AdminDashboard.jsx
│   │       ├── hooks/
│   │       │   └── useAnalytics.js
│   │       ├── api/
│   │       │   └── analyticsApi.js
│   │       └── index.js
│   │
│   ├── shared/
│   │   ├── ui/
│   │   │   ├── Button.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── TextInput.jsx
│   │   │   ├── Dropdown.jsx
│   │   │   ├── Badge.jsx
│   │   │   ├── Spinner.jsx
│   │   │   └── Toast.jsx
│   │   ├── layouts/
│   │   │   ├── AuthenticatedLayout.jsx
│   │   │   ├── GuestLayout.jsx
│   │   │   └── AdminLayout.jsx
│   │   ├── hooks/
│   │   │   ├── useToast.js
│   │   │   ├── useDebounce.js
│   │   │   └── useMediaQuery.js
│   │   └── utils/
│   │       ├── formatETB.js
│   │       ├── formatDate.js
│   │       └── apiClient.js
│   │
│   ├── App.jsx
│   └── main.jsx
│
├── package.json
├── tailwind.config.js
└── vite.config.js
```
