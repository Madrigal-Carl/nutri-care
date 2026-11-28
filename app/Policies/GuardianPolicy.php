<?php

namespace App\Policies;

use App\Models\Guardian;
use App\Models\User;

/**
 * Health workers manage guardians of their own barangay only; admins have no access.
 */
class GuardianPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('manage guardians');
    }

    public function create(User $user): bool
    {
        return $user->can('manage guardians');
    }

    public function view(User $user, Guardian $guardian): bool
    {
        return $this->managesBarangayOf($user, $guardian);
    }

    public function update(User $user, Guardian $guardian): bool
    {
        return $this->managesBarangayOf($user, $guardian);
    }

    /** Archive (soft delete). */
    public function delete(User $user, Guardian $guardian): bool
    {
        return $this->managesBarangayOf($user, $guardian);
    }

    public function restore(User $user, Guardian $guardian): bool
    {
        return $this->managesBarangayOf($user, $guardian);
    }

    private function managesBarangayOf(User $user, Guardian $guardian): bool
    {
        return $user->can('manage guardians') && $user->barangay_id !== null && $user->barangay_id === $guardian->barangay_id;
    }
}
