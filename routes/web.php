<?php

use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

// Health worker area: scoped to the user's barangay.
Route::middleware(['auth', 'verified', 'role:health_worker'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

// Administrator area.
Route::middleware(['auth', 'verified', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::inertia('/', 'admin/dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
