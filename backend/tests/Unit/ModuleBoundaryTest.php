<?php

declare(strict_types=1);

namespace Tests\Unit;

use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use Tests\TestCase;

class ModuleBoundaryTest extends TestCase
{
    public function test_anti_cheat_quiz_mutates_campaign_budgets_only_via_contract(): void
    {
        $restrictedDirs = [
            app_path('Modules/AntiCheatQuiz/Actions'),
            app_path('Modules/AntiCheatQuiz/Controllers'),
            app_path('Modules/AntiCheatQuiz/Commands'),
        ];

        foreach ($restrictedDirs as $dir) {
            foreach ($this->phpFiles($dir) as $filePath) {
                $contents = (string) file_get_contents($filePath);

                $this->assertStringNotContainsString(
                    'App\\Modules\\CampaignMedia\\Models\\Campaign',
                    $contents,
                    "{$filePath} must depend on CampaignBudgetInterface instead of Campaign model."
                );

                $this->assertStringNotContainsString(
                    'remaining_budget',
                    $contents,
                    "{$filePath} must not mutate Campaign::remaining_budget directly."
                );
            }
        }
    }

    public function test_payout_disbursement_uses_wallet_contract_instead_of_ledger_model(): void
    {
        $restrictedDirs = [
            app_path('Modules/PayoutDisbursement/Actions'),
            app_path('Modules/PayoutDisbursement/Controllers'),
            app_path('Modules/PayoutDisbursement/Jobs'),
        ];

        foreach ($restrictedDirs as $dir) {
            foreach ($this->phpFiles($dir) as $filePath) {
                $contents = (string) file_get_contents($filePath);

                $this->assertStringNotContainsString(
                    'App\\Modules\\LedgerWallet\\Models\\WalletLedger',
                    $contents,
                    "{$filePath} must mutate balances through WalletBalanceInterface."
                );
            }
        }
    }

    /**
     * @return list<string>
     */
    private function phpFiles(string $directory): array
    {
        $files = [];
        $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($directory));

        foreach ($iterator as $file) {
            if ($file->isFile() && $file->getExtension() === 'php') {
                $files[] = $file->getPathname();
            }
        }

        return $files;
    }
}
