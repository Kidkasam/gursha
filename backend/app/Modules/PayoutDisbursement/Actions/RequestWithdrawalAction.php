<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\AuthIdentity\Support\PhoneNumberNormalizer;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\LedgerWallet\Exceptions\InsufficientFundsException;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class RequestWithdrawalAction
{
    public const MINIMUM_CASHOUT_ETB = 100.0;

    public const NBE_DAILY_CEILING_ETB = 5000.0;

    public const NBE_MONTHLY_CEILING_ETB = 30000.0;

    public function __construct(
        protected WalletBalanceInterface $walletBalance
    ) {}

    public function execute(int $userId, Money $amount, PayoutMethod $method, string $accountNumber): WithdrawalRequest
    {
        $minimum = Money::fromETB(self::MINIMUM_CASHOUT_ETB);
        $dailyCeiling = Money::fromETB(self::NBE_DAILY_CEILING_ETB);
        $monthlyCeiling = Money::fromETB(self::NBE_MONTHLY_CEILING_ETB);

        // 1. Minimum cashout threshold enforcement
        if ($amount->isLessThan($minimum)) {
            throw new InvalidArgumentException(
                sprintf('Minimum cashout amount is %.2f ETB.', self::MINIMUM_CASHOUT_ETB)
            );
        }

        $destinationCandidates = $this->normalizeAccountCandidates($method, $accountNumber);
        $canonicalAccount = $this->canonicalAccountNumber($method, $accountNumber);
        $boundMethods = $method === PayoutMethod::CBE_BIRR
            ? [PayoutMethod::CBE_BIRR->value]
            : [PayoutMethod::TELEBIRR->value, PayoutMethod::AIRTIME->value];

        return DB::transaction(function () use ($userId, $amount, $method, $canonicalAccount, $boundMethods, $destinationCandidates, $dailyCeiling, $monthlyCeiling) {
            // Lock user before computing NBE cumulative windows so concurrent withdrawals serialize
            $user = User::query()->where('id', $userId)->lockForUpdate()->firstOrFail();

            if (! $user->isPhoneVerified()) {
                throw new InvalidArgumentException(
                    'Please verify your phone number before requesting a withdrawal.'
                );
            }

            // Prevent multiple viewer accounts from funneling cashouts into the same Telebirr/airtime phone or CBE account
            $boundToOtherUser = WithdrawalRequest::query()
                ->whereIn('method', $boundMethods)
                ->whereIn('account_number', $destinationCandidates)
                ->whereIn('status', [
                    WithdrawalStatus::COMPLETED,
                    WithdrawalStatus::PROCESSING,
                    WithdrawalStatus::PENDING,
                ])
                ->where('user_id', '!=', $userId)
                ->exists();

            if ($boundToOtherUser) {
                throw new InvalidArgumentException(
                    'This payout destination is already bound to another viewer account.'
                );
            }

            // 2. National Bank of Ethiopia (NBE) 24-hour daily limit enforcement
            $past24hTotal = Money::fromETB((float) WithdrawalRequest::where('user_id', $userId)
                ->whereIn('status', [
                    WithdrawalStatus::COMPLETED,
                    WithdrawalStatus::PROCESSING,
                    WithdrawalStatus::PENDING,
                ])
                ->where('created_at', '>=', now()->subHours(24))
                ->sum('amount'));

            if ($dailyCeiling->isLessThan($past24hTotal->add($amount))) {
                $remainingSantim = max(0, $dailyCeiling->santim - $past24hTotal->santim);
                $remaining = Money::fromSantim($remainingSantim);
                throw new InvalidArgumentException(
                    sprintf(
                        'NBE Compliance: Daily cashout limit of %.2f ETB exceeded. You can withdraw at most %s ETB in the next 24 hours.',
                        self::NBE_DAILY_CEILING_ETB,
                        $remaining->format()
                    )
                );
            }

            // 3. National Bank of Ethiopia (NBE) 30-day cumulative monthly limit enforcement
            $past30dTotal = Money::fromETB((float) WithdrawalRequest::where('user_id', $userId)
                ->whereIn('status', [
                    WithdrawalStatus::COMPLETED,
                    WithdrawalStatus::PROCESSING,
                    WithdrawalStatus::PENDING,
                ])
                ->where('created_at', '>=', now()->subDays(30))
                ->sum('amount'));

            if ($monthlyCeiling->isLessThan($past30dTotal->add($amount))) {
                throw new InvalidArgumentException(
                    sprintf(
                        'NBE Compliance: Monthly cumulative cashout ceiling of %.2f ETB exceeded.',
                        self::NBE_MONTHLY_CEILING_ETB
                    )
                );
            }

            $reference = 'WD-' . date('Ymd') . '-' . Str::upper(Str::random(8));

            // 4. Debit available ledger balance using pessimistic row lock
            $debited = $this->walletBalance->debit($userId, $amount, $reference);

            if (! $debited) {
                throw new InsufficientFundsException('Insufficient funds in wallet for this withdrawal.');
            }

            // 5. Create pending withdrawal record with canonical account identifier
            return WithdrawalRequest::create([
                'user_id' => $userId,
                'reference' => $reference,
                'amount' => $amount->toDecimal(),
                'method' => $method,
                'account_number' => $canonicalAccount,
                'status' => WithdrawalStatus::PENDING,
            ]);
        });
    }

    private function canonicalAccountNumber(PayoutMethod $method, string $accountNumber): string
    {
        $trimmed = trim($accountNumber);

        if ($method === PayoutMethod::CBE_BIRR) {
            return strtoupper((string) preg_replace('/\s+/', '', $trimmed));
        }

        $local = PhoneNumberNormalizer::toLocal($trimmed);

        return $local !== '' ? $local : $trimmed;
    }

    /**
     * @return list<string>
     */
    private function normalizeAccountCandidates(PayoutMethod $method, string $accountNumber): array
    {
        $trimmed = trim($accountNumber);

        if ($method === PayoutMethod::CBE_BIRR) {
            $compact = strtoupper((string) preg_replace('/\s+/', '', $trimmed));

            return array_values(array_unique([$trimmed, $compact]));
        }

        $local = PhoneNumberNormalizer::toLocal($trimmed);
        $international = PhoneNumberNormalizer::toInternational($trimmed);

        return array_values(array_unique(array_filter([$trimmed, $local, $international])));
    }
}
