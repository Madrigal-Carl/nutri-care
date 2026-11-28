<?php

use App\Http\Controllers\AccountSetupController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

// Invite link: verify email + set password (signature checked in the controller).
Route::middleware('guest')->controller(AccountSetupController::class)->group(function () {
    Route::get('account/setup/{user}', 'show')->name('account.setup');
    Route::post('account/setup/{user}', 'store')->middleware('throttle:6,1')->name('account.setup.store');
});

// Health worker area: scoped to the user's barangay.
Route::middleware(['auth', 'verified', 'role:health_worker'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

// Administrator area.
Route::middleware(['auth', 'verified', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::inertia('/', 'admin/dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
