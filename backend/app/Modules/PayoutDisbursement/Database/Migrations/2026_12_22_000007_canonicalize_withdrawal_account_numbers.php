<?php

declare(strict_types=1);

use App\Shared\Enums\PayoutMethod;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('withdrawal_requests') || ! Schema::hasColumn('withdrawal_requests', 'account_number')) {
            return;
        }

        DB::table('withdrawal_requests')
            ->select(['id', 'method', 'account_number'])
            ->orderBy('id')
            ->chunkById(200, function ($rows): void {
                foreach ($rows as $row) {
                    $canonical = $this->canonicalize((string) $row->method, (string) $row->account_number);
                    if ($canonical !== '' && $canonical !== $row->account_number) {
                        DB::table('withdrawal_requests')
                            ->where('id', $row->id)
                            ->update(['account_number' => $canonical]);
                    }
                }
            });
    }

    public function down(): void
    {
        // Canonical phone/account normalization is non-destructive and intentionally preserved on rollback.
    }

    private function canonicalize(string $method, string $accountNumber): string
    {
        $trimmed = trim($accountNumber);
        if ($trimmed === '') {
            return '';
        }

        if ($method === PayoutMethod::CBE_BIRR->value) {
            return strtoupper((string) preg_replace('/\s+/', '', $trimmed));
        }

        $clean = (string) preg_replace('/[\s\-\(\)]+/', '', $trimmed);
        if (str_starts_with($clean, '+251')) {
            return '0' . substr($clean, 4);
        }
        if (str_starts_with($clean, '251')) {
            return '0' . substr($clean, 3);
        }
        if (preg_match('/^[79]\d{8}$/', $clean) === 1) {
            return '0' . $clean;
        }

        return $clean;
    }
};
