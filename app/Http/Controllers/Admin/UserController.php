<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\Barangay;
use App\Models\User;
use App\Support\SearchTerm;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Health worker accounts. Administrators are never listed or managed here, and
 * accounts are deactivated, never deleted.
 */
class UserController extends Controller
{
    /** Invites per pending user per 10-minute window (the create counts as one). */
    private const INVITES_PER_WINDOW = 3;

    public function index(Request $request): Response
    {
        $deactivated = $request->query('records') === 'deactivated';

        $users = $this->healthWorkers()
            ->with('barangay.municipality')
            ->withCount('registeredChildren')
            ->where('is_active', ! $deactivated)
            ->when($request->string('barangay')->toString(), fn (Builder $q, string $ids) => $q->whereIn('barangay_id', explode(',', $ids)))
            ->when($request->query('email') === 'verified', fn (Builder $q) => $q->whereNotNull('email_verified_at'))
            ->when($request->query('email') === 'pending', fn (Builder $q) => $q->whereNull('email_verified_at'))
            ->when($request->string('q')->toString(), function (Builder $q, string $term): void {
                $like = SearchTerm::contains($term);
                $q->where(fn (Builder $w) => $w->where('name', 'like', $like)->orWhere('email', 'like', $like));
            })
            ->orderBy('name')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'barangay_id' => $user->barangay_id,
                'barangay' => $user->barangay?->label(),
                'verified' => $user->email_verified_at !== null,
                'is_active' => $user->is_active,
                'children_recorded' => $user->registered_children_count,
                'last_login_at' => $user->last_login_at?->toIso8601String(),
                'invited_at' => $user->created_at?->toDateString(),
            ]);

        $active = fn () => $this->healthWorkers()->where('is_active', true);
        $perBarangay = $active()->groupBy('barangay_id')->pluck(DB::raw('COUNT(*)'), 'barangay_id');
        $barangays = Barangay::with('municipality')->orderBy('name')->get();
        $filtered = explode(',', $request->string('barangay')->toString());

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'facets' => [
                // Only barangays with health workers (or already chosen), out of 218.
                'barangays' => $barangays
                    ->filter(fn (Barangay $b) => isset($perBarangay[$b->id]) || in_array((string) $b->id, $filtered, true))
                    ->map(fn (Barangay $b) => ['value' => (string) $b->id, 'label' => $b->label(), 'count' => (int) ($perBarangay[$b->id] ?? 0)])
                    ->values(),
                'email' => [
                    'verified' => $active()->whereNotNull('email_verified_at')->count(),
                    'pending' => $active()->whereNull('email_verified_at')->count(),
                ],
                'records' => [
                    'active' => $active()->count(),
                    'deactivated' => $this->healthWorkers()->where('is_active', false)->count(),
                ],
            ],
            'barangays' => $barangays->map(fn (Barangay $b) => ['id' => $b->id, 'name' => $b->label()]),
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        // No usable password until the invite link is opened (verify + set password).
        $user = DB::transaction(function () use ($request) {
            $user = User::create([...$request->validated(), 'password' => Str::random(64)]);
            $user->assignRole('health_worker');

            return $user;
        });

        $user->sendEmailVerificationNotification();
        RateLimiter::hit($this->inviteKey($user), 600);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Invite sent to {$user->email}."]);

        return back();
    }

    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $this->ensureHealthWorker($user);
        $user->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Health worker updated.']);

        return back();
    }

    public function resendInvite(User $user): RedirectResponse
    {
        $this->ensureHealthWorker($user);

        if ($user->hasVerifiedEmail()) {
            return $this->refuse("{$user->name} has already verified their email.");
        }

        $sent = RateLimiter::attempt(
            $this->inviteKey($user),
            self::INVITES_PER_WINDOW,
            fn () => $user->sendEmailVerificationNotification(),
            600,
        );

        if (! $sent) {
            $minutes = (int) ceil(RateLimiter::availableIn($this->inviteKey($user)) / 60);

            return $this->refuse("Too many invites sent to {$user->email}. Try again in {$minutes} min.");
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => "Invite sent again to {$user->email}."]);

        return back();
    }

    public function deactivate(User $user): RedirectResponse
    {
        return $this->setActive($user, false);
    }

    public function reactivate(User $user): RedirectResponse
    {
        return $this->setActive($user, true);
    }

    private function setActive(User $user, bool $active): RedirectResponse
    {
        $this->ensureHealthWorker($user);
        $user->forceFill(['is_active' => $active])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => $user->name.($active ? ' reactivated.' : ' deactivated.')]);

        return back();
    }

    /** @return Builder<User> */
    private function healthWorkers(): Builder
    {
        return User::role('health_worker');
    }

    private function ensureHealthWorker(User $user): void
    {
        abort_unless($user->hasRole('health_worker'), 404);
    }

    private function inviteKey(User $user): string
    {
        return "invite:{$user->id}";
    }

    private function refuse(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

        return back()->withErrors(['invite' => $message]);
    }
}
