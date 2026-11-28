<?php

namespace App\Http\Middleware;

use App\Models\ChildLatestStatus;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => fn () => $this->sharedUser($request->user()),
            ],
            // Follow-ups badge in the health worker sidebar.
            'overdueCount' => fn () => $request->user()?->hasRole('health_worker')
                ? ChildLatestStatus::visibleTo($request->user())->where('is_overdue', true)->count()
                : null,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * Only what the UI needs: identity, role and permission names, and the barangay.
     *
     * @return array{id: int, name: string, email: string, email_verified_at: mixed, roles: list<string>, permissions: list<string>, barangay: array{id: int, name: string}|null}|null
     */
    private function sharedUser(?User $user): ?array
    {
        if ($user === null) {
            return null;
        }

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'email_verified_at' => $user->email_verified_at,
            'roles' => array_values($user->getRoleNames()->all()),
            'permissions' => array_values($user->getAllPermissions()->pluck('name')->all()),
            'barangay' => $user->barangay?->only(['id', 'name']),
        ];
    }
}
