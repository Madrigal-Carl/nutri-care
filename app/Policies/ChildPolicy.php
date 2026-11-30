<?php

namespace App\Policies;

use App\Models\Child;
use App\Models\User;

/**
 * Health workers manage children of their own barangay only. Admins have no access to
 * child records; they see them through dashboards and reports (separation of duties).
 */
class ChildPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('manage children');
    }

    public function create(User $user): bool
    {
        return $user->can('manage children');
    }

    public function view(User $user, Child $child): bool
    {
        return $this->managesBarangayOf($user, $child, 'manage children');
    }

    public function update(User $user, Child $child): bool
    {
        return $this->managesBarangayOf($user, $child, 'manage children');
    }

    /** Archive (soft delete). */
    public function delete(User $user, Child $child): bool
    {
        return $this->managesBarangayOf($user, $child, 'manage children');
    }

    public function restore(User $user, Child $child): bool
    {
        return $this->managesBarangayOf($user, $child, 'manage children');
    }

    public function measure(User $user, Child $child): bool
    {
        return $this->managesBarangayOf($user, $child, 'record measurements');
    }

    private function managesBarangayOf(User $user, Child $child, string $permission): bool
    {
        return $user->can($permission) && $user->barangay_id !== null && $user->barangay_id === $child->barangayId();
    }
}
