<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Roles and the permission matrix from 02-system-flow-and-roles.md.
 */
class RolePermissionSeeder extends Seeder
{
    /** @var array<string, list<string>> */
    public const MATRIX = [
        'admin' => ['manage users', 'manage barangays', 'manage status settings', 'manage who standards', 'view all barangays', 'view reports', 'export reports'],
        'health_worker' => ['manage guardians', 'manage children', 'record measurements', 'view reports', 'export reports'],
    ];

    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (self::MATRIX as $role => $permissions) {
            foreach ($permissions as $permission) {
                Permission::findOrCreate($permission);
            }

            Role::findOrCreate($role)->syncPermissions($permissions);
        }
    }
}
