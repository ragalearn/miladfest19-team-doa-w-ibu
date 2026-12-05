<?php

namespace App\Models\Concerns;

use LogicException;

/**
 * Snapshot / hasil analisis tidak boleh diubah atau dihapus dari aplikasi.
 * Analisis ulang = record baru (append-only).
 */
trait Immutable
{
    public static function bootImmutable(): void
    {
        static::updating(fn () => throw new LogicException(static::class.' bersifat immutable.'));
        static::deleting(fn () => throw new LogicException(static::class.' bersifat immutable.'));
    }
}
