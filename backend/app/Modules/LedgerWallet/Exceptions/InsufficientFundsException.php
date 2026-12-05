<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Exceptions;

use InvalidArgumentException;

class InsufficientFundsException extends InvalidArgumentException {}
