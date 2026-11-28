<?php

namespace App\Models\Concerns;

use LogicException;

/**
 * For models backed by a SQL view: every value is derived, so writes are refused.
 */
trait ReadOnlyView
{
    /**
     * @param  array<string, mixed>  $options
     */
    public function save(array $options = []): bool
    {
        throw new LogicException(static::class.' is backed by a view and is read-only.');
    }

    public function delete(): ?bool
    {
        throw new LogicException(static::class.' is backed by a view and is read-only.');
    }
}
