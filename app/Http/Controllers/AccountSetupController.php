<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The invite link (business rule 3a): verify the email and set the first password.
 * The signature is checked here rather than by the `signed` middleware, so an expired,
 * tampered or already-used link renders the "Link expired" state instead of a 403 page.
 */
class AccountSetupController extends Controller
{
    public function show(Request $request, User $user): Response
    {
        if (! $this->linkIsUsable($request, $user)) {
            return Inertia::render('auth/setup-account', ['expired' => true]);
        }

        return Inertia::render('auth/setup-account', [
            'expired' => false,
            'name' => $user->name,
            'email' => $user->email,
            'barangay' => $user->barangay?->name,
        ]);
    }

    public function store(Request $request, User $user): RedirectResponse
    {
        if (! $this->linkIsUsable($request, $user)) {
            return redirect()->to($request->fullUrl());
        }

        $validated = $request->validate([
            'password' => ['required', 'string', 'confirmed', Password::min(8)->numbers()],
        ]);

        // Setting the password and verifying the email succeed or fail together.
        DB::transaction(function () use ($user, $validated) {
            $user->forceFill(['password' => $validated['password']])->save();
            $user->markEmailAsVerified();
        });

        return to_route('login')->with('status', __('Email verified. You can log in now.'));
    }

    /**
     * Valid signature within 72 hours, and single use: refused once the email is verified.
     */
    private function linkIsUsable(Request $request, User $user): bool
    {
        return $request->hasValidSignature() && ! $user->hasVerifiedEmail();
    }
}
