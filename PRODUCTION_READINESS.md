# Gursha Platform: Production Readiness Audit & Gap Analysis

> **Project:** Gursha (Rewarded Attention & Ad-Fintech Platform)  
> **Architecture:** Dual Modular Monolith (Laravel 12 Backend + React 19 Frontend)  
> **Status:** Feature Complete Scaffolding & Initial Merges  
> **Target Market:** Ethiopia (Telebirr, CBE Birr, Ethio Telecom Airtime, ETB Currency)  
> **Generated:** November 2026  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [P0: Critical Security Vulnerabilities (Immediate Exploits)](#2-p0-critical-security-vulnerabilities-immediate-exploits)
3. [P0: Financial Integrity & Real-Money Gaps](#3-p0-financial-integrity--real-money-gaps)
4. [P1: Production Infrastructure & Containerization](#4-p1-production-infrastructure--containerization)
5. [P1: Disconnected Features & UI Incompleteness](#5-p1-disconnected-features--ui-incompleteness)
6. [P1: Automated Testing & Verification Deficit](#6-p1-automated-testing--verification-deficit)
7. [P2: Ethiopian Market Compliance & Localization](#7-p2-ethiopian-market-compliance--localization)
8. [Production Readiness Checklist & Execution Plan](#8-production-readiness-checklist--execution-plan)

---

## 1. Executive Summary

Gursha's foundational architecture is built on a clean **Dual Modular Monolith** pattern:
- **Backend:** Laravel 12, PHP 8.2+, Action-Domain-Responder (ADR), PostgreSQL, Redis, Sanctum, AfroMessage SMS, Chapa & SantimPay adapters.
- **Frontend:** React 19, Vite 6, Tailwind CSS 3, Feature-Sliced Modules, Shared UI Design System.

While all 6 domain modules (`AuthIdentity`, `CampaignMedia`, `AntiCheatQuiz`, `LedgerWallet`, `PayoutDisbursement`, `AnalyticsReporting`) have been structured and merged, **the system is not yet production-ready**. Deploying the current codebase will result in financial loss, bot abuse, server crashes under real traffic, and failed airtime disbursements.

---

## 2. P0: Critical Security Vulnerabilities (Immediate Exploits)

These issues represent severe security loopholes that can be exploited on Day 1 by bots, malicious viewers, or bad actors.

### 2.1 Question ID Spoofing in Attention Quiz
- **File:** `backend/app/Modules/AntiCheatQuiz/Controllers/QuizVerificationController.php` (Lines 40–43)
- **Problem:** The endpoint accepts whatever `question_id` the client sends and grades it directly. It never checks if that `question_id` actually belongs to the campaign linked to the current playback session.
- **Attack Scenario:** A bot starts a session for a high-paying campaign, but submits `question_id: 1` (where the answer is known: *"Yes, I watched it attentively"*). The quiz passes and rewards are credited for any campaign without the user watching the ad.
- **Remediation:**
  ```php
  // Verify question strictly belongs to this session's campaign
  $question = Question::where('id', $request->validated('question_id'))
      ->where('campaign_id', $session->campaign_id)
      ->firstOrFail();
  ```

### 2.2 Broken Ownership & IDOR in Campaign Budget Top-Up
- **Files:**
  - `backend/app/Modules/CampaignMedia/Controllers/CampaignManagementController.php` (Lines 27–35)
  - `backend/app/Modules/CampaignMedia/Actions/TopUpCampaignBudgetAction.php` (Lines 13–25)
  - `backend/app/Modules/CampaignMedia/Requests/TopUpCampaignBudgetRequest.php` (Lines 18–22)
- **Problem:** `TopUpCampaignBudgetAction` finds the campaign by ID and adds the budget without checking if `$campaign->advertiser_id === $request->user()->id`.
- **Attack Scenario:** Any logged-in advertiser can submit another advertiser's campaign ID and manipulate its budget or trigger state changes without authorization.
- **Remediation:** Add authorization rule in `TopUpCampaignBudgetRequest`:
  ```php
  Campaign::where('id', $this->campaign_id)
      ->where('advertiser_id', $this->user()->id)
      ->exists();
  ```

### 2.3 Simultaneous Ad Farming (No Concurrent Session Lock)
- **File:** `backend/app/Modules/AntiCheatQuiz/Actions/InitiatePlaybackSessionAction.php`
- **Problem:** Users can call `POST /api/sessions/start` repeatedly in parallel tabs or via automated scripts. Each call locks campaign funds into reserved budget without checking if the user already has an active playback session in progress.
- **Attack Scenario:** A user opens 25 tabs simultaneously, locking budgets across all campaigns and gaming the reward loop.
- **Remediation:** Enforce a single active session lock per user:
  ```php
  $activeSessionExists = AdInteraction::where('user_id', $userId)
      ->where('completed', false)
      ->where('created_at', '>=', now()->subMinutes(5))
      ->exists();

  if ($activeSessionExists) {
      abort(409, 'You already have an active ad session in progress.');
  }
  ```

### 2.4 Device Fingerprinting Middleware is Empty
- **File:** `backend/app/Http/Middleware/VerifyDeviceFingerprint.php` (Lines 15–17)
- **File:** `backend/app/Modules/AuthIdentity/Actions/VerifyDeviceFingerprintAction.php` (Lines 11–15)
- **Problem:** Both files contain only `// TODO` comments and return `true`.
- **Attack Scenario:** A single fraudster on one physical phone or VPS can create dozens of accounts, bypassing the daily 15-ad limit (Sybil attack).
- **Remediation:** Implement hardware/browser fingerprint validation (FingerprintJS / WebGL / Canvas hash) and restrict devices to a maximum of 2 viewer accounts.

### 2.5 Missing Frontend Route Guards
- **File:** `frontend/src/App.jsx` (Lines 61–76)
- **Problem:** No role-based route protection exists. Any viewer who logs in can type `/admin`, `/admin/payouts`, or `/advertiser` in their browser and access administrative and advertiser interfaces.
- **Remediation:** Create a `<ProtectedRoute allowedRoles={['admin']}>` wrapper component that redirects unauthorized users to `/feed` or renders a clean 403 page.

---

## 3. P0: Financial Integrity & Real-Money Gaps

### 3.1 Unfunded Campaigns (Free Advertising Vulnerability)
- **Files:**
  - `backend/app/Modules/CampaignMedia/Actions/CreateCampaignAction.php`
  - `backend/app/Modules/CampaignMedia/Actions/TopUpCampaignBudgetAction.php`
- **Problem:** Creating or topping up a campaign sets `remaining_budget` directly in the database without collecting actual money from the advertiser.
- **Production Requirement:**
  1. Campaigns must be created in `draft` status with `0.00` active balance.
  2. The platform must generate a Chapa or SantimPay checkout session redirecting the advertiser to pay via Telebirr or Bank Card.
  3. The campaign budget must only be credited upon verified HMAC webhook payment confirmation.

### 3.2 Bulk Airtime Adapter is a Stub
- **File:** `backend/app/Modules/PayoutDisbursement/Adapters/BulkAirtimeAdapter.php` (Lines 18–27)
- **Problem:** Returns a mock string (`ethio_airtime_...`) and logs to file. Real users requesting airtime cashouts have money permanently debited from their ledger, but **never receive any airtime** on their phone.
- **Production Requirement:** Connect to a real Ethio Telecom B2B API or a licensed VAS aggregator (e.g., AfroMessage Airtime API or SantimPay Airtime).

### 3.3 Missing Gateway Reconciliation Worker
- **Problem:** If a payment gateway webhook drops due to a network glitch or gateway timeout, cashouts remain permanently stuck in `PROCESSING` status.
- **Production Requirement:** Create a scheduled console command (`payouts:reconcile-stale`) running every 15 minutes that:
  - Queries `WithdrawalRequest::where('status', 'processing')->where('updated_at', '<', now()->subMinutes(15))`.
  - Inquires transaction status via Chapa/SantimPay verification APIs.
  - Finalizes successful payouts as `COMPLETED` or rejects and auto-refunds failed ones back to the viewer's double-entry ledger.

---

## 4. P1: Production Infrastructure & Containerization

### 4.1 Backend Development Server in Dockerfile
- **File:** `backend/Dockerfile` (Line 34)
- **Current Command:** `CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]`
- **Problem:** `php artisan serve` is a single-threaded PHP built-in web server meant solely for local development. Under modest concurrency (5–10 users), requests queue, block, and timeout.
- **Production Requirement:**
  - Use **FrankenPHP** (native Caddy with worker mode for Laravel 12) or **Nginx + PHP-FPM**.
  - Enable production OPcache (`opcache.validate_timestamps=0`).
  - Run `php artisan config:cache`, `route:cache`, and `view:cache` during image build.

### 4.2 Frontend Development Server in Dockerfile
- **File:** `frontend/Dockerfile` (Line 15)
- **Current Command:** `CMD ["npm", "run", "dev", "--", "--host"]`
- **Problem:** Runs Vite in development mode inside the container, consuming excessive RAM/CPU and serving unbundled, unminified files.
- **Production Requirement:**
  - Multi-stage Docker build:
    1. Stage 1 (`node:20-alpine`): Run `npm ci && npm run build`.
    2. Stage 2 (`nginx:alpine`): Copy built `dist/` into Nginx web root.
  - Serve static assets with Gzip/Brotli compression, 1-year immutable caching for `/assets/`, and SPA routing fallback (`try_files $uri /index.html`).

### 4.3 Missing Production CORS Configuration
- **File:** `backend/config/cors.php` (Does not exist)
- **Problem:** Without strict CORS configuration, either cross-origin requests fail or API endpoints remain open to any requesting origin.
- **Production Requirement:** Publish and configure `cors.php` to restrict `allowed_origins` exclusively to production domains and mobile apps.

---

## 5. P1: Disconnected Features & UI Incompleteness

### 5.1 Market Survey Feature is Disconnected
- **Files:**
  - Frontend: `frontend/src/modules/anti-cheat-quiz/components/MarketSurveyStep.jsx`
  - Backend: `backend/app/Modules/AntiCheatQuiz/Actions/RecordSurveyResponseAction.php`
- **Problem:** The component and the action exist, but there is no API route, no controller method, and `MarketSurveyStep.jsx` is never imported or rendered in `PlaybackSessionPage.jsx`. The advertiser survey data collection loop is dead code.

### 5.2 Synthetic Fallback Data in Analytics Dashboards
- **Files:**
  - `frontend/src/modules/analytics-reporting/pages/AdvertiserDashboard.jsx` (Lines 12–17)
  - `frontend/src/modules/analytics-reporting/pages/AdminDashboard.jsx` (Lines 14–18)
- **Problem:** When backend data is unpopulated or returns empty, components fall back to hardcoded numbers:
  - `recallRate ?? 85`
  - `blockedSkips ?? 580`
  - `consumedSpend ?? 15400`
- **Production Requirement:** Display genuine empty states (*"No views recorded yet"*) so metrics reflect actual financial and campaign performance.

### 5.3 Campaign Creator Missing Quiz & Demographic Inputs
- **File:** `frontend/src/modules/campaign-media/components/CampaignCreateModal.jsx`
- **Problem:** The creation modal only accepts Title, Video URL, Budget, and Reward Per View.
- **Production Requirement:** Allow advertisers to:
  1. Define 2 custom quiz questions with correct answer options.
  2. Set demographic targeting (target cities, gender, age range).
  3. Set target video duration in seconds.

### 5.4 Adaptive Video Streaming (Bandwidth in Ethiopia)
- **Problem:** The player expects direct video URLs (e.g. Google Cloud Storage MP4 links). Under Ethiopian mobile conditions (variable 3G/4G bandwidth), high bitrate MP4s fail or cause heavy data drain.
- **Production Requirement:** Integrate Cloudflare Stream Direct Upload with adaptive HLS/DASH streaming (360p/480p default).

---

## 6. P1: Automated Testing & Verification Deficit

### 6.1 Zero Test Coverage
- **Location:** `backend/tests/` and `backend/app/Modules/*/`
- **Current State:** Only default Laravel `ExampleTest.php` exists. There are **0 unit tests and 0 integration tests** across the entire project.
- **High Financial Risk:** Minor changes could cause:
  - Double-withdrawal race conditions.
  - Balance calculation desynchronization.
  - Bypassed anti-cheat verification.

### 6.2 Essential Test Suite to Implement
1. **Financial Ledger Tests:**
   - Concurrent withdrawal requests verify row-level locking (`lockForUpdate`).
   - Overdraft protection (rejecting debits exceeding available balance).
   - Reversal and refund accuracy.
2. **Anti-Cheat Verification Tests:**
   - Speed hack detection triggers when submission occurs earlier than video duration.
   - Seek and tab blur penalty flag enforcement.
   - Question mismatch rejection.
   - Daily ad cap enforcement (15 ads per 24 hours).
3. **Webhook Security Tests:**
   - Valid HMAC signature acceptance.
   - Tampered payload or invalid signature rejection (HTTP 401).
   - Idempotent handling of duplicate webhook deliveries.

---

## 7. P2: Ethiopian Market Compliance & Localization

1. **National Bank of Ethiopia (NBE) & KYC Limits:**
   - Formalize daily and monthly payout ceilings per phone number/citizen ID.
   - Maintain immutable ledger audit trails for tax and regulatory inspections.
2. **Bilingual Localization (Amharic & English):**
   - Provide an English / Amharic (አማርኛ) toggle across viewer onboarding, video playback alerts, quiz timer dialogs, and cashout confirmations.
3. **Legal Terms & Fraud Disclaimers:**
   - Publish Viewer Terms of Service, Anti-Fraud Policies, and Advertiser Escrow Agreement.

---

## 8. Production Readiness Checklist & Execution Plan

```
PHASE 1: CRITICAL SECURITY & EXPLOIT FIXES (P0)
[x] 1.1 Patch Question ID ownership validation in QuizVerificationController.php
[x] 1.2 Add advertiser campaign ownership authorization to TopUpCampaignBudgetRequest.php
[x] 1.3 Add single concurrent playback session lock in InitiatePlaybackSessionAction.php
[x] 1.4 Implement browser/hardware fingerprint binding in VerifyDeviceFingerprint.php
[x] 1.5 Add role-based ProtectedRoute guards in frontend App.jsx

PHASE 2: FINTECH & REAL MONEY INTEGRITY (P0)
[x] 2.1 Implement Advertiser Deposit/Checkout flow (Chapa/SantimPay) before campaign goes live
[x] 2.2 Replace stub BulkAirtimeAdapter with real telecom VAS airtime API
[x] 2.3 Implement scheduled payouts:reconcile command for stuck in-flight withdrawals
[x] 2.4 Replace synthetic fallback numbers in Analytics dashboards with clean empty states

PHASE 3: PRODUCTION CONTAINERIZATION & DEVOPS (P1)
[x] 3.1 Migrate backend Dockerfile from 'artisan serve' to FrankenPHP or Nginx + PHP-FPM
[x] 3.2 Migrate frontend Dockerfile from 'vite dev' to multi-stage Nginx static build
[x] 3.3 Configure production CORS whitelist in backend
[x] 3.4 Wire production environment secrets & automated database backup cron

PHASE 4: TESTING & CORE FEATURE COMPLETION (P1 & P2)
[x] 4.1 Write integration test suite for LedgerWallet (concurrency, overdraft, refunds)
[x] 4.2 Write integration test suite for AntiCheatQuiz (speed-hack, questions, blurs)
[x] 4.3 Write webhook signature verification test suite for Chapa & SantimPay
[x] 4.4 Hook up MarketSurveyStep.jsx into PlaybackSessionPage.jsx
[x] 4.5 Add quiz question & demographic inputs to CampaignCreateModal.jsx
[ ] 4.6 Add Amharic / English localization toggle

PHASE 5: PRODUCTION HARDENING & RELIABILITY (P0 & P1)
[x] 5.1 Implement application-wide API rate-limiting & Anti-DDoS throttling across all sensitive routes
[x] 5.2 Implement deep infrastructure health check probes (/healthz, /up, /api/health) & Docker container healthchecks
[x] 5.3 Write comprehensive feature test suite for rate-limiting and health check probes

PHASE 6: ANTI-FRAUD, NBE COMPLIANCE & AUDIT LOGGING (P0 & P1)
[x] 6.1 Implement hardware device fingerprinting binding with max 2 accounts per physical device limit
[x] 6.2 Enforce National Bank of Ethiopia (NBE) 5,000 ETB daily & 30,000 ETB monthly cashout ceilings
[x] 6.3 Implement webhook timestamp replay defense (5-min window) and IP whitelist validation
[x] 6.4 Implement immutable financial and administrative audit logging table and service
[x] 6.5 Write comprehensive feature test suite covering anti-fraud, NBE ceilings, and audit logs
```
