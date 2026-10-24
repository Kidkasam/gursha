# Dual Modular Monolith Architecture: Scaffold Inventory

> **Project:** Gursha Platform  
> **Blueprint Reference:** `docs/DUAL_MODULAR_MONOLITH_ARCHITECTURE.md`  
> **Generation Date:** 2026-10-24  
> **Status:** All directories and scaffold files created; no business logic implemented.

---

## 1. Executive Summary

This inventory documents the scaffold of the **Dual Modular Monolith Architecture** split top-level into `backend/` (Laravel 12 / PHP 8.2+) and `frontend/` (React 19 / Vite 6 / Tailwind CSS 3).

### Key Architectural Boundaries
- **Backend Paradigm:** Domain-Driven Modular Monolith (ADR - Action-Domain-Responder + Clean Architecture).
- **Frontend Paradigm:** Feature-Sliced Modular Monolith (Feature Modules with Public Barrel `index.js` + Shared Dumb UI Design System).
- **Module Parity:** 1-to-1 exact alignment across 6 domain features (`AuthIdentity`, `CampaignMedia`, `AntiCheatQuiz`, `LedgerWallet`, `PayoutDisbursement`, `AnalyticsReporting`).
- **Isolation Rule:** Cross-module imports in frontend strictly go through `@/modules/{module-name}` (no deep imports permitted).

---

## 2. Distinction: Pre-Existing vs. Scaffolded Files

| Category | Description | Status |
|:---|:---|:---|
| **Base Laravel Framework** | `backend/artisan`, `backend/composer.json`, `backend/bootstrap/*`, `backend/config/*`, `backend/routes/console.php` (moved into `backend/` from root) | Pre-existing framework files preserved |
| **Backend Shared Kernel** | `backend/app/Shared/Enums/*`, `backend/app/Shared/ValueObjects/*`, `backend/app/Shared/Services/*` | **Created by this task** |
| **Backend Middleware & Providers** | `backend/app/Http/Middleware/*`, `backend/app/Providers/ModuleAutoloadServiceProvider.php` | **Created by this task** |
| **Backend Domain Modules (6)** | `backend/app/Modules/{Domain}/*` (Actions, Controllers, Requests, Resources, Contracts, DTOs, Models, Events, Routes, Migrations, ServiceProviders) | **Created by this task** |
| **Frontend Core & Config** | `frontend/package.json`, `frontend/vite.config.js`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/index.html`, `frontend/src/App.jsx`, `frontend/src/main.jsx`, `frontend/src/index.css` | **Created by this task** |
| **Frontend Shared Kernel** | `frontend/src/shared/ui/*`, `frontend/src/shared/layouts/*`, `frontend/src/shared/hooks/*`, `frontend/src/shared/utils/*` | **Created by this task** |
| **Frontend Feature Slices (6)**| `frontend/src/modules/{module-name}/*` (components, pages, hooks, api, types, store, and public `index.js`) | **Created by this task** |

---

## 3. Backend Module Inventory

### 3.1 AuthIdentity (`backend/app/Modules/AuthIdentity/`)
| File | Type | Namespace / Signature | Purpose |
|:---|:---|:---|:---|
| `Actions/AuthenticateUserAction.php` | Action | `App\Modules\AuthIdentity\Actions` | User credentials authentication |
| `Actions/RegisterViewerAction.php` | Action | `App\Modules\AuthIdentity\Actions` | Viewer registration |
| `Actions/UpdateDemographicsAction.php` | Action | `App\Modules\AuthIdentity\Actions` | User demographic updates |
| `Actions/VerifyDeviceFingerprintAction.php` | Action | `App\Modules\AuthIdentity\Actions` | Device fingerprint verification |
| `Actions/SendPhoneOtpAction.php` | Action | `App\Modules\AuthIdentity\Actions` | SMS OTP dispatch |
| `Controllers/LoginController.php` | Controller | `App\Modules\AuthIdentity\Controllers` | Login endpoint handler |
| `Controllers/RegisterController.php` | Controller | `App\Modules\AuthIdentity\Controllers` | Registration endpoint handler |
| `Controllers/ProfileDemographicsController.php` | Controller | `App\Modules\AuthIdentity\Controllers` | Demographics update handler |
| `Controllers/PhoneOtpController.php` | Controller | `App\Modules\AuthIdentity\Controllers` | Phone OTP handler |
| `Requests/LoginRequest.php` | Form Request | `App\Modules\AuthIdentity\Requests` | Validation rules for login |
| `Requests/RegisterRequest.php` | Form Request | `App\Modules\AuthIdentity\Requests` | Validation rules for registration |
| `Requests/UpdateDemographicsRequest.php` | Form Request | `App\Modules\AuthIdentity\Requests` | Validation rules for demographics |
| `Resources/UserResource.php` | API Resource | `App\Modules\AuthIdentity\Resources` | User JSON transformer |
| `Resources/DemographicProfileResource.php` | API Resource | `App\Modules\AuthIdentity\Resources` | Demographics JSON transformer |
| `Contracts/UserTargetingInterface.php` | Contract | `App\Modules\AuthIdentity\Contracts` | Public interface for demographic queries |
| `DTOs/UserDemographicDTO.php` | DTO | `App\Modules\AuthIdentity\DTOs` | Immutable demographic data carrier |
| `Models/User.php` | Eloquent Model| `App\Modules\AuthIdentity\Models` | Viewer/Advertiser/Admin entity |
| `Events/UserRegisteredEvent.php` | Event | `App\Modules\AuthIdentity\Events` | Event fired on viewer registration |
| `Routes/web.php` | Routes | Web route loader | Web routes placeholder |
| `Routes/api.php` | Routes | API route loader | REST endpoints: `/api/auth/*` |
| `Database/Migrations/0001_01_01_000000_create_users_table.php` | Migration | Anonymous migration | Users table schema definition |
| `AuthIdentityServiceProvider.php` | Provider | `App\Modules\AuthIdentity` | Module route & migration registration |

### 3.2 CampaignMedia (`backend/app/Modules/CampaignMedia/`)
| File | Type | Namespace / Signature | Purpose |
|:---|:---|:---|:---|
| `Actions/FetchEligibleCampaignsAction.php` | Action | `App\Modules\CampaignMedia\Actions` | Queries active ads matching demographics |
| `Actions/CreateCampaignAction.php` | Action | `App\Modules\CampaignMedia\Actions` | Persists advertiser campaign |
| `Actions/DeductCampaignBudgetAction.php` | Action | `App\Modules\CampaignMedia\Actions` | Deducts CPV funds from campaign |
| `Actions/GenerateSignedVideoTokenAction.php` | Action | `App\Modules\CampaignMedia\Actions` | Generates signed Cloudflare CDN tokens |
| `Actions/TopUpCampaignBudgetAction.php` | Action | `App\Modules\CampaignMedia\Actions` | Adds budget to existing campaign |
| `Controllers/CampaignFeedController.php` | Controller | `App\Modules\CampaignMedia\Controllers` | GET `/api/campaigns/feed` |
| `Controllers/CampaignManagementController.php`| Controller | `App\Modules\CampaignMedia\Controllers` | POST `/api/campaigns`, top-up |
| `Controllers/VideoPlaybackTokenController.php`| Controller | `App\Modules\CampaignMedia\Controllers` | POST `/api/campaigns/{id}/token` |
| `Requests/CreateCampaignRequest.php` | Form Request | `App\Modules\CampaignMedia\Requests` | Validation for campaign creation |
| `Requests/TopUpCampaignBudgetRequest.php`| Form Request | `App\Modules\CampaignMedia\Requests` | Validation for budget top-up |
| `Resources/CampaignResource.php` | API Resource | `App\Modules\CampaignMedia\Resources` | Campaign JSON transformer |
| `Contracts/CampaignBudgetInterface.php` | Contract | `App\Modules\CampaignMedia\Contracts` | Public budget deduction contract |
| `DTOs/CampaignDTO.php` | DTO | `App\Modules\CampaignMedia\DTOs` | Campaign creation data carrier |
| `Models/Campaign.php` | Eloquent Model| `App\Modules\CampaignMedia\Models` | Ad campaign entity |
| `Events/CampaignBudgetDepletedEvent.php` | Event | `App\Modules\CampaignMedia\Events` | Fired when remaining budget hits 0 |
| `Routes/web.php` | Routes | Web route loader | Web routes placeholder |
| `Routes/api.php` | Routes | API route loader | REST endpoints: `/api/campaigns/*` |
| `Database/Migrations/2026_01_01_000001_create_campaigns_table.php` | Migration | Anonymous migration | Campaigns table schema |
| `CampaignMediaServiceProvider.php` | Provider | `App\Modules\CampaignMedia` | Module provider |

### 3.3 AntiCheatQuiz (`backend/app/Modules/AntiCheatQuiz/`)
| File | Type | Namespace / Signature | Purpose |
|:---|:---|:---|:---|
| `Actions/InitiatePlaybackSessionAction.php` | Action | `App\Modules\AntiCheatQuiz\Actions` | Begins locked video watch session |
| `Actions/ValidateAntiScrubTelemetryAction.php`| Action | `App\Modules\AntiCheatQuiz\Actions` | Validates scrub & tab blur telemetry |
| `Actions/GradeQuizAnswersAction.php` | Action | `App\Modules\AntiCheatQuiz\Actions` | Evaluates 15s timed quiz submission |
| `Actions/RecordSurveyResponseAction.php` | Action | `App\Modules\AntiCheatQuiz\Actions` | Records 1-question market research |
| `Actions/VerifyAndRewardSessionAction.php`| Action | `App\Modules\AntiCheatQuiz\Actions` | Confirms session & triggers wallet credit |
| `Controllers/PlaybackSessionController.php` | Controller | `App\Modules\AntiCheatQuiz\Controllers` | POST `/api/sessions/start`, `/telemetry` |
| `Controllers/QuizVerificationController.php` | Controller | `App\Modules\AntiCheatQuiz\Controllers` | POST `/api/sessions/verify` |
| `Requests/PlaybackTelemetryRequest.php` | Form Request | `App\Modules\AntiCheatQuiz\Requests` | Telemetry input validation |
| `Requests/SubmitQuizAnswersRequest.php` | Form Request | `App\Modules\AntiCheatQuiz\Requests` | Quiz answer validation |
| `Resources/QuizQuestionResource.php` | API Resource | `App\Modules\AntiCheatQuiz\Resources` | Quiz questions JSON transformer |
| `Resources/VerificationResultResource.php` | API Resource | `App\Modules\AntiCheatQuiz\Resources` | Verification outcome transformer |
| `Contracts/VerificationEngineInterface.php`| Contract | `App\Modules\AntiCheatQuiz\Contracts` | Session validity public contract |
| `DTOs/TelemetryVerificationDTO.php` | DTO | `App\Modules\AntiCheatQuiz\DTOs` | Playback telemetry data carrier |
| `Models/Question.php` | Eloquent Model| `App\Modules\AntiCheatQuiz\Models` | Ad attention quiz questions |
| `Models/AdInteraction.php` | Eloquent Model| `App\Modules\AntiCheatQuiz\Models` | Watch session tracking record |
| `Models/SurveyResponse.php` | Eloquent Model| `App\Modules\AntiCheatQuiz\Models` | Viewer survey answers |
| `Events/AdVerifiedSuccessfully.php` | Event | `App\Modules\AntiCheatQuiz\Events` | Fired when ad is fully verified |
| `Routes/web.php` | Routes | Web route loader | Web routes placeholder |
| `Routes/api.php` | Routes | API route loader | REST endpoints: `/api/sessions/*` |
| `Database/Migrations/2026_01_01_000002_create_questions_table.php` | Migration | Anonymous migration | Questions table schema |
| `Database/Migrations/2026_01_01_000003_create_ad_interactions_table.php` | Migration | Anonymous migration | Ad interactions schema |
| `Database/Migrations/2026_01_01_000004_create_survey_responses_table.php` | Migration | Anonymous migration | Survey responses schema |
| `AntiCheatQuizServiceProvider.php` | Provider | `App\Modules\AntiCheatQuiz` | Module provider |

### 3.4 LedgerWallet (`backend/app/Modules/LedgerWallet/`)
| File | Type | Namespace / Signature | Purpose |
|:---|:---|:---|:---|
| `Actions/CreditWalletRewardAction.php` | Action | `App\Modules\LedgerWallet\Actions` | Immutable credit transaction |
| `Actions/DebitWalletForWithdrawalAction.php` | Action | `App\Modules\LedgerWallet\Actions` | Immutable debit transaction with overdraft protection |
| `Actions/CalculateAvailableBalanceAction.php`| Action | `App\Modules\LedgerWallet\Actions` | Computes double-entry ledger sum |
| `Controllers/WalletOverviewController.php` | Controller | `App\Modules\LedgerWallet\Controllers` | GET `/api/wallet` |
| `Requests/WalletBalanceRequest.php` | Form Request | `App\Modules\LedgerWallet\Requests` | Wallet request validation |
| `Resources/WalletBalanceResource.php` | API Resource | `App\Modules\LedgerWallet\Resources` | Balance & threshold JSON transformer |
| `Contracts/WalletBalanceInterface.php` | Contract | `App\Modules\LedgerWallet\Contracts` | Public balance, credit & debit API |
| `DTOs/LedgerTransactionDTO.php` | DTO | `App\Modules\LedgerWallet\DTOs` | Ledger entry data carrier |
| `DTOs/WalletBalanceDTO.php` | DTO | `App\Modules\LedgerWallet\DTOs` | Balance summary data carrier |
| `Models/WalletLedger.php` | Eloquent Model| `App\Modules\LedgerWallet\Models` | Append-only financial ledger entity |
| `Events/WalletBalanceUpdatedEvent.php` | Event | `App\Modules\LedgerWallet\Events` | Fired on ledger balance updates |
| `Routes/web.php` | Routes | Web route loader | Web routes placeholder |
| `Routes/api.php` | Routes | API route loader | REST endpoints: `/api/wallet` |
| `Database/Migrations/2026_01_01_000005_create_wallet_ledgers_table.php` | Migration | Anonymous migration | Ledger table schema |
| `LedgerWalletServiceProvider.php` | Provider | `App\Modules\LedgerWallet` | Module provider |

### 3.5 PayoutDisbursement (`backend/app/Modules/PayoutDisbursement/`)
| File | Type | Namespace / Signature | Purpose |
|:---|:---|:---|:---|
| `Actions/RequestWithdrawalAction.php` | Action | `App\Modules\PayoutDisbursement\Actions` | Enforces 100 ETB gate & initiates payout |
| `Actions/DisburseTelebirrPayoutAction.php` | Action | `App\Modules\PayoutDisbursement\Actions` | Telebirr payout gateway adapter |
| `Actions/DisburseCbeBirrPayoutAction.php` | Action | `App\Modules\PayoutDisbursement\Actions` | CBE Birr payout gateway adapter |
| `Actions/DisburseAirtimePayoutAction.php` | Action | `App\Modules\PayoutDisbursement\Actions` | Ethio Telecom airtime adapter |
| `Actions/ProcessDailyPayoutBatchAction.php` | Action | `App\Modules\PayoutDisbursement\Actions` | Batch processor for approved payouts |
| `Controllers/WithdrawalRequestController.php`| Controller | `App\Modules\PayoutDisbursement\Controllers` | POST `/api/payouts/withdraw` |
| `Controllers/AdminPayoutApprovalController.php`| Controller | `App\Modules\PayoutDisbursement\Controllers` | Admin approval queue endpoints |
| `Adapters/ChapaPayoutAdapter.php` | Adapter | `App\Modules\PayoutDisbursement\Adapters` | Chapa disbursement gateway |
| `Adapters/SantimPayAdapter.php` | Adapter | `App\Modules\PayoutDisbursement\Adapters` | SantimPay disbursement gateway |
| `Adapters/BulkAirtimeAdapter.php` | Adapter | `App\Modules\PayoutDisbursement\Adapters` | Ethio Telecom airtime gateway |
| `Requests/RequestWithdrawalRequest.php` | Form Request | `App\Modules\PayoutDisbursement\Requests` | Withdrawal request validation |
| `Resources/WithdrawalRequestResource.php` | API Resource | `App\Modules\PayoutDisbursement\Resources` | Withdrawal status transformer |
| `Contracts/PayoutGatewayInterface.php` | Contract | `App\Modules\PayoutDisbursement\Contracts` | Gateway disbursement contract |
| `DTOs/WithdrawalRequestDTO.php` | DTO | `App\Modules\PayoutDisbursement\DTOs` | Cashout request data carrier |
| `Models/WithdrawalRequest.php` | Eloquent Model| `App\Modules\PayoutDisbursement\Models` | Withdrawal entity |
| `Events/PayoutDisbursedEvent.php` | Event | `App\Modules\PayoutDisbursement\Events` | Fired when cashout is completed |
| `Routes/web.php` | Routes | Web route loader | Web routes placeholder |
| `Routes/api.php` | Routes | API route loader | REST endpoints: `/api/payouts/*` |
| `Database/Migrations/2026_01_01_000006_create_withdrawal_requests_table.php` | Migration | Anonymous migration | Withdrawal requests schema |
| `PayoutDisbursementServiceProvider.php` | Provider | `App\Modules\PayoutDisbursement` | Module provider |

### 3.6 AnalyticsReporting (`backend/app/Modules/AnalyticsReporting/`)
| File | Type | Namespace / Signature | Purpose |
|:---|:---|:---|:---|
| `Actions/CalculateBrandRecallRateAction.php` | Action | `App\Modules\AnalyticsReporting\Actions` | Comprehension score computation |
| `Actions/AggregateSurveySentimentAction.php`| Action | `App\Modules\AnalyticsReporting\Actions` | Survey sentiment percentage aggregator |
| `Actions/CompilePlatformFinancialsAction.php`| Action | `App\Modules\AnalyticsReporting\Actions` | Platform margins & cashflow overview |
| `Actions/ExportOptInLeadsCsvAction.php` | Action | `App\Modules\AnalyticsReporting\Actions` | Generates streamed CSV download |
| `Controllers/AdvertiserAnalyticsController.php`| Controller | `App\Modules\AnalyticsReporting\Controllers` | GET `/api/analytics/campaign/{id}` |
| `Controllers/AdminDashboardController.php` | Controller | `App\Modules\AnalyticsReporting\Controllers` | GET `/api/analytics/admin/overview` |
| `Controllers/LeadsExportController.php` | Controller | `App\Modules\AnalyticsReporting\Controllers` | GET `/api/analytics/campaign/{id}/leads/csv` |
| `Requests/AnalyticsFilterRequest.php` | Form Request | `App\Modules\AnalyticsReporting\Requests` | Date range / filter validation |
| `Resources/AnalyticsReportResource.php` | API Resource | `App\Modules\AnalyticsReporting\Resources` | Analytics JSON transformer |
| `Contracts/AnalyticsAggregationInterface.php`| Contract | `App\Modules\AnalyticsReporting\Contracts` | Public analytics contract |
| `DTOs/AnalyticsMetricsDTO.php` | DTO | `App\Modules\AnalyticsReporting\DTOs` | Metrics data carrier |
| `Models/AnalyticsReport.php` | Eloquent Model| `App\Modules\AnalyticsReporting\Models` | Aggregated report snapshot entity |
| `Routes/web.php` | Routes | Web route loader | Web routes placeholder |
| `Routes/api.php` | Routes | API route loader | REST endpoints: `/api/analytics/*` |
| `Database/Migrations/2026_01_01_000007_create_analytics_reports_table.php` | Migration | Anonymous migration | Analytics reports schema |
| `AnalyticsReportingServiceProvider.php` | Provider | `App\Modules\AnalyticsReporting` | Module provider |

---

## 4. Backend Shared Infrastructure

| File | Type | Namespace / Signature | Purpose |
|:---|:---|:---|:---|
| `backend/app/Shared/Enums/UserRole.php` | Enum | `App\Shared\Enums` | `VIEWER`, `ADVERTISER`, `ADMIN` |
| `backend/app/Shared/Enums/CampaignStatus.php` | Enum | `App\Shared\Enums` | `DRAFT`, `ACTIVE`, `PAUSED`, `COMPLETED`, `DEPLETED` |
| `backend/app/Shared/Enums/LedgerEntryType.php`| Enum | `App\Shared\Enums` | `CREDIT_REWARD`, `DEBIT_WITHDRAWAL`, `REVERSAL` |
| `backend/app/Shared/Enums/PayoutMethod.php` | Enum | `App\Shared\Enums` | `TELEBIRR`, `CBE_BIRR`, `AIRTIME` |
| `backend/app/Shared/Enums/WithdrawalStatus.php`| Enum | `App\Shared\Enums` | `PENDING`, `PROCESSING`, `COMPLETED`, `REJECTED` |
| `backend/app/Shared/ValueObjects/Money.php` | Value Object | `App\Shared\ValueObjects` | Immutable ETB currency representation |
| `backend/app/Shared/ValueObjects/PhoneNumber.php` | Value Object | `App\Shared\ValueObjects` | Ethiopian phone number value object |
| `backend/app/Shared/Services/CdnTokenSigner.php`| Service | `App\Shared\Services` | Signed token generator for Cloudflare stream |
| `backend/app/Http/Middleware/HandleInertiaRequests.php` | Middleware | `App\Http\Middleware` | Inertia.js props & asset versioning |
| `backend/app/Http/Middleware/EnforceDailyAdCap.php` | Middleware | `App\Http\Middleware` | Daily ad viewing gate middleware |
| `backend/app/Http/Middleware/VerifyDeviceFingerprint.php` | Middleware | `App\Http\Middleware` | Anti-fraud device hash validator |
| `backend/app/Http/Kernel.php` | HTTP Kernel | `App\Http` | Middleware pipeline registration |
| `backend/app/Providers/ModuleAutoloadServiceProvider.php` | Provider | `App\Providers` | Auto-registers all 6 module service providers |
| `backend/bootstrap/providers.php` | Configuration | Bootstrap config | Registered providers array |

---

## 5. Frontend Module Inventory

Each frontend module follows the strict Feature-Sliced Modular Monolith anatomy:

```
frontend/src/modules/{module-name}/
├── components/
├── pages/
├── hooks/
├── api/
├── types/
├── store/
└── index.js (PUBLIC BARREL EXPORT)
```

### 5.1 auth-identity (`frontend/src/modules/auth-identity/`)
| File | Type | Export Name | Purpose |
|:---|:---|:---|:---|
| `components/LoginForm.jsx` | Component | `LoginForm` (default) | Sign-in credentials form |
| `components/RegisterForm.jsx` | Component | `RegisterForm` (default) | Viewer sign-up form |
| `components/PhoneOtpInput.jsx` | Component | `PhoneOtpInput` (default) | 6-digit SMS OTP verification input |
| `components/DemographicsForm.jsx` | Component | `DemographicsForm` (default) | Age, gender, city selection form |
| `pages/LoginPage.jsx` | Page View | `LoginPage` (default) | Full-screen login view |
| `pages/RegisterPage.jsx` | Page View | `RegisterPage` (default) | Full-screen registration view |
| `pages/ProfileSettingsPage.jsx` | Page View | `ProfileSettingsPage` (default)| Full-screen demographic profile view |
| `hooks/useAuth.js` | Custom Hook | `useAuth` | Authentication session & credentials handler |
| `hooks/useDeviceFingerprint.js` | Custom Hook | `useDeviceFingerprint` | Canvas/WebGL device hash generator |
| `api/authApi.js` | API Client | `loginApi`, `registerApi`, etc. | Axios calls to `/api/auth/*` |
| `types/index.js` | Types/Constants | `UserRole` | Role constants & DTO shapes |
| `store/index.js` | Store | `initialAuthState` | Feature-scoped state store |
| `index.js` | Barrel Export | Public exports | Public contract (Rule 1 & Rule 2) |

### 5.2 campaign-media (`frontend/src/modules/campaign-media/`)
| File | Type | Export Name | Purpose |
|:---|:---|:---|:---|
| `components/CampaignCard.jsx` | Component | `CampaignCard` (default) | Ad card with reward badge |
| `components/CampaignFeedList.jsx` | Component | `CampaignFeedList` (default) | Responsive grid of ad cards |
| `components/CampaignCreateModal.jsx` | Component | `CampaignCreateModal` (default)| Advertiser ad setup modal |
| `pages/FeedPage.jsx` | Page View | `FeedPage` (default) | Main viewer ad feed page |
| `hooks/useCampaignFeed.js` | Custom Hook | `useCampaignFeed` | Feed loader with daily limits |
| `api/campaignApi.js` | API Client | `fetchCampaignFeedApi`, etc. | Axios calls to `/api/campaigns/*` |
| `types/index.js` | Types/Constants | `CampaignStatus` | Campaign status enum |
| `store/index.js` | Store | `initialCampaignState` | Feature-scoped campaign feed state |
| `index.js` | Barrel Export | Public exports | Public module export contract |

### 5.3 anti-cheat-quiz (`frontend/src/modules/anti-cheat-quiz/`)
| File | Type | Export Name | Purpose |
|:---|:---|:---|:---|
| `components/AntiScrubPlayer.jsx` | Component | `AntiScrubPlayer` (default) | Locked scrubber & tab-blur pause player |
| `components/TimedQuizModal.jsx` | Component | `TimedQuizModal` (default) | 15s countdown timed quiz modal |
| `components/MarketSurveyStep.jsx` | Component | `MarketSurveyStep` (default) | 1-question consumer survey step |
| `components/RewardCelebration.jsx` | Component | `RewardCelebration` (default) | Animated "+5 ETB" credit confirmation |
| `pages/PlaybackSessionPage.jsx` | Page View | `PlaybackSessionPage` (default)| Coordinated ad watch & verification view |
| `hooks/useVisibilityDetector.js` | Custom Hook | `useVisibilityDetector` | Detects document.hidden & window blur |
| `hooks/useCountdownTimer.js` | Custom Hook | `useCountdownTimer` | Strict 15-second countdown timer |
| `hooks/useVerificationSession.js`| Custom Hook | `useVerificationSession` | Session state machine (start -> watch -> verify) |
| `api/verificationApi.js` | API Client | `startPlaybackSessionApi`, etc.| Axios calls to `/api/sessions/*` |
| `types/index.js` | Types/Constants | `VerificationStatus` | Verification status constants |
| `store/index.js` | Store | `initialQuizState` | Session tracking feature state |
| `index.js` | Barrel Export | Public exports | Public contract (Rule 1 & Rule 2) |

### 5.4 ledger-wallet (`frontend/src/modules/ledger-wallet/`)
| File | Type | Export Name | Purpose |
|:---|:---|:---|:---|
| `components/WalletBalanceCard.jsx` | Component | `WalletBalanceCard` (default)| Balance display & 100 ETB progress bar |
| `components/LedgerHistoryTable.jsx`| Component | `LedgerHistoryTable` (default)| Immutable double-entry transaction log |
| `components/LiveBalanceBadge.jsx` | Component | `LiveBalanceBadge` (default) | Navbar live ETB pill (used in layouts) |
| `pages/WalletPage.jsx` | Page View | `WalletPage` (default) | Viewer financial ledger dashboard |
| `hooks/useWallet.js` | Custom Hook | `useWallet` | Wallet balance & ledger transaction loader |
| `api/walletApi.js` | API Client | `fetchWalletOverviewApi` | Axios calls to `/api/wallet` |
| `types/index.js` | Types/Constants | `LedgerEntryType` | Transaction types enum |
| `store/index.js` | Store | `initialWalletState` | Wallet feature-scoped state |
| `index.js` | Barrel Export | Public exports | Public contract (Rule 1 & Rule 2) |

### 5.5 payout-disbursement (`frontend/src/modules/payout-disbursement/`)
| File | Type | Export Name | Purpose |
|:---|:---|:---|:---|
| `components/CashoutModal.jsx` | Component | `CashoutModal` (default) | Gateway selector (Telebirr, CBE, Airtime) |
| `components/PayoutStatusBadge.jsx` | Component | `PayoutStatusBadge` (default)| Visual status badge (Pending, Completed, etc.) |
| `components/AdminPayoutQueueTable.jsx`| Component | `AdminPayoutQueueTable` (default)| Admin batch disbursement table |
| `pages/PayoutQueuePage.jsx` | Page View | `PayoutQueuePage` (default) | Disbursement queue admin view |
| `hooks/usePayoutRequest.js` | Custom Hook | `usePayoutRequest` | 100 ETB gate validator & submission hook |
| `api/payoutApi.js` | API Client | `requestWithdrawalApi`, etc. | Axios calls to `/api/payouts/*` |
| `types/index.js` | Types/Constants | `PayoutMethod` | Supported payout methods |
| `store/index.js` | Store | `initialPayoutState` | Payout queue feature state |
| `index.js` | Barrel Export | Public exports | Public contract (Rule 1 & Rule 2) |

### 5.6 analytics-reporting (`frontend/src/modules/analytics-reporting/`)
| File | Type | Export Name | Purpose |
|:---|:---|:---|:---|
| `components/BrandRecallBarChart.jsx` | Component | `BrandRecallBarChart` (default)| Comprehension percentage bar chart |
| `components/SurveySentimentPie.jsx`| Component | `SurveySentimentPie` (default)| Market research sentiment breakdown |
| `components/DemographicsMap.jsx` | Component | `DemographicsMap` (default) | Regional reach breakdown |
| `components/AntifraudStatsCard.jsx` | Component | `AntifraudStatsCard` (default)| Blocked tab skips & attention score card |
| `components/CsvExportButton.jsx` | Component | `CsvExportButton` (default) | Download opt-in viewer leads CSV button |
| `pages/AdvertiserDashboard.jsx` | Page View | `AdvertiserDashboard` (default)| Corporate analytics portal |
| `pages/AdminDashboard.jsx` | Page View | `AdminDashboard` (default) | Super-admin platform control room |
| `hooks/useAnalytics.js` | Custom Hook | `useAnalytics` | Campaign analytics loader |
| `api/analyticsApi.js` | API Client | `fetchCampaignAnalyticsApi` | Axios calls to `/api/analytics/*` |
| `types/index.js` | Types/Constants | `MetricType` | Metric type constants |
| `store/index.js` | Store | `initialAnalyticsState` | Analytics feature-scoped state |
| `index.js` | Barrel Export | Public exports | Public contract (Rule 1 & Rule 2) |

---

## 6. Frontend Shared Kernel

### 6.1 Dumb UI Elements (`frontend/src/shared/ui/`)
- `Button.jsx`: Universal action button (supports variants: primary, secondary, danger, outline).
- `Modal.jsx`: Accessible modal dialog wrapper.
- `TextInput.jsx`: Controlled input with label and validation error.
- `Dropdown.jsx`: Controlled select dropdown with placeholder and error state.
- `Badge.jsx`: Pill badge with variant colorings.
- `Spinner.jsx`: CSS animated loading spinner.
- `Toast.jsx`: Ephemeral notification toast.
- `index.js`: Barrel export for all dumb UI elements.

### 6.2 Layouts (`frontend/src/shared/layouts/`)
- `AuthenticatedLayout.jsx`: Application shell with header, footer, and modular `LiveBalanceBadge` from `@/modules/ledger-wallet`.
- `GuestLayout.jsx`: Centered card layout for public authentication screens.
- `AdminLayout.jsx`: Sidebar navigation layout for admin views.
- `index.js`: Barrel export for layouts.

### 6.3 Domain-Agnostic Hooks (`frontend/src/shared/hooks/`)
- `useToast.js`: Toast notification controller.
- `useDebounce.js`: Input debounce utility.
- `useMediaQuery.js`: CSS media query matcher.
- `index.js`: Barrel export for shared hooks.

### 6.4 Shared Utilities (`frontend/src/shared/utils/`)
- `formatETB.js`: Currency formatting utility (`"150.00 ETB"`).
- `formatDate.js`: Locale date formatting.
- `apiClient.js`: Configured Axios client with CSRF token and baseURL.
- `index.js`: Barrel export for shared utilities.

---

## 7. Verification & Health Report

1. **PHP Syntax & Linting:**
   - Command: `php -l {file}` across all files in `backend/app/`
   - **Result:** `ALL PHP FILES PASSED LINT VALIDATION!` (0 syntax errors).
2. **Laravel Route Autoloading:**
   - Command: `php artisan route:list`
   - **Result:** All 25 routes across the 6 modules auto-registered and resolved without errors.
3. **Module Migration Discovery:**
   - Command: `php artisan migrate:status`
   - **Result:** All 7 module-local migrations detected in their respective domain directories (`backend/app/Modules/{Module}/Database/Migrations/`).
4. **Frontend Barrel Exports:**
   - Every module has a root `index.js` public contract.
   - Cross-module interaction verified: `AuthenticatedLayout.jsx` strictly imports `import { LiveBalanceBadge } from '@/modules/ledger-wallet';`.
5. **Vite & Tailwind Configuration:**
   - `frontend/vite.config.js`: `@` alias correctly mapped to `src/`.
   - `frontend/tailwind.config.js`: Content paths encompass `./index.html` and `./src/**/*.{js,ts,jsx,tsx}`.
