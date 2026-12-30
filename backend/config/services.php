<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'cloudflare' => [
        'stream_key_id' => env('CLOUDFLARE_STREAM_KEY_ID'),
        'stream_private_key' => env('CLOUDFLARE_STREAM_PRIVATE_KEY'),
        'turnstile_secret_key' => env('CLOUDFLARE_TURNSTILE_SECRET_KEY', '1x0000000000000000000000000000000AA'),
        'turnstile_site_key' => env('CLOUDFLARE_TURNSTILE_SITE_KEY', '1x00000000000000000000AA'),
        'turnstile_enabled' => env('CLOUDFLARE_TURNSTILE_ENABLED', true),
    ],

    'sms' => [
        'driver' => env('SMS_DRIVER', 'afromessage'),
        'afromessage_token' => env('AFROMESSAGE_TOKEN'),
        'afromessage_sender_id' => env('AFROMESSAGE_SENDER_ID', 'Gursha'),
    ],

    'telegram' => [
        'bot_username' => env('TELEGRAM_BOT_USERNAME', 'gursha_verify_bot'),
        'bot_token' => env('TELEGRAM_BOT_TOKEN'),
        'webhook_secret' => env('TELEGRAM_WEBHOOK_SECRET'),
    ],

    'chapa' => [
        'secret_key' => env('CHAPA_SECRET_KEY'),
        'public_key' => env('CHAPA_PUBLIC_KEY'),
        'webhook_secret' => env('CHAPA_WEBHOOK_SECRET'),
        'base_url' => env('CHAPA_BASE_URL')
            ?: (str_starts_with((string) env('CHAPA_SECRET_KEY', ''), 'CHAPA_')
                ? 'https://api.chapa.global/v1'
                : 'https://api.chapa.co/v1'),
        'frontend_url' => env('FRONTEND_URL', 'http://localhost:5180'),
        'telebirr_bank_code' => env('CHAPA_TELEBIRR_BANK_CODE'),
        'cbe_bank_code' => env('CHAPA_CBE_BANK_CODE'),
        'test_transfer_status' => env('CHAPA_TEST_TRANSFER_STATUS', 'success'),
        'force_http_in_tests' => false,
    ],

    'santimpay' => [
        'token' => env('SANTIMPAY_TOKEN'),
        'merchant_id' => env('SANTIMPAY_MERCHANT_ID'),
        'private_key' => env('SANTIMPAY_PRIVATE_KEY'),
        'base_url' => env('SANTIMPAY_BASE_URL', 'https://services.santimpay.com/api/v1'),
    ],

    'airtime' => [
        'driver' => env('AIRTIME_DRIVER', 'afromessage'),
        'afromessage_token' => env('AFROMESSAGE_AIRTIME_TOKEN', env('AFROMESSAGE_TOKEN')),
        'afromessage_url' => env('AFROMESSAGE_AIRTIME_URL', 'https://api.afromessage.com/api/airtime'),
        'santimpay_token' => env('SANTIMPAY_AIRTIME_TOKEN', env('SANTIMPAY_TOKEN')),
    ],

    'webhooks' => [
        'allowed_ips' => env('WEBHOOK_ALLOWED_IPS') ? array_filter(array_map('trim', explode(',', env('WEBHOOK_ALLOWED_IPS')))) : [],
        'replay_window_seconds' => (int) env('WEBHOOK_REPLAY_WINDOW_SECONDS', 300),
        'allow_unsigned_local' => filter_var(env('WEBHOOK_ALLOW_UNSIGNED_LOCAL', false), FILTER_VALIDATE_BOOL),
    ],

    'verify_et' => [
        'enabled' => (bool) env('VERIFY_ET_ENABLED', false),
        'api_key' => env('VERIFY_ET_API_KEY'),
        'base_url' => env('VERIFY_ET_BASE_URL', 'https://verify.et'),
        'expected_account' => env('VERIFY_ET_EXPECTED_ACCOUNT'),
        'timeout' => (int) env('VERIFY_ET_TIMEOUT', 20),
    ],

    'monitoring' => [
        'sentry_dsn' => env('SENTRY_LARAVEL_DSN'),
        'error_webhook_url' => env('ERROR_WEBHOOK_URL'),
        'client_error_webhook_limit_per_min' => (int) env('CLIENT_ERROR_WEBHOOK_LIMIT_PER_MIN', 5),
    ],

    'ads' => [
        'daily_cap' => (int) env('DAILY_AD_CAP', 10),
        'require_campaign_question' => filter_var(env('ADS_REQUIRE_CAMPAIGN_QUESTION', env('APP_ENV', 'local') === 'production'), FILTER_VALIDATE_BOOL),
        'max_fingerprints_per_ip_hourly' => (int) env('MAX_FINGERPRINTS_PER_IP_HOURLY', 30),
    ],

];
