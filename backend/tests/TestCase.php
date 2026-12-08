<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Cache;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Clear persistent cache stores (such as Redis in CI) so rate limits
        // and transient keys never bleed between test methods.
        Cache::flush();
    }
}
