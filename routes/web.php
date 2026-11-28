<?php

use App\Http\Controllers\AccountSetupController;
use App\Http\Controllers\Admin\BarangayController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\MunicipalityController;
use App\Http\Controllers\Admin\PurokController;
use App\Http\Controllers\Admin\StandardController;
use App\Http\Controllers\Admin\StatusController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\ChildController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FollowUpController;
use App\Http\Controllers\GuardianController;
use App\Http\Controllers\MeasurementController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\WelcomeController;
use Illuminate\Support\Facades\Route;

Route::get('/', WelcomeController::class)->name('home');

// Invite link: verify email + set password (signature checked in the controller).
Route::middleware('guest')->controller(AccountSetupController::class)->group(function () {
    Route::get('account/setup/{user}', 'show')->name('account.setup');
    Route::post('account/setup/{user}', 'store')->middleware('throttle:6,1')->name('account.setup.store');
});

// Reports, both roles: health workers see their barangay, administrators every barangay.
Route::middleware(['auth', 'verified'])->controller(ReportController::class)->group(function () {
    Route::get('reports', 'index')->middleware('permission:view reports')->name('reports.index');
    Route::get('reports/export', 'export')->middleware('permission:export reports')->name('reports.export');
});

// Health worker area: scoped to the user's barangay.
Route::middleware(['auth', 'verified', 'role:health_worker'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('follow-ups', [FollowUpController::class, 'index'])->name('follow-ups.index');

    // No DELETE routes: records are archived and restored, never deleted.
    Route::middleware('permission:manage children')->controller(ChildController::class)->group(function () {
        Route::get('children', 'index')->name('children.index');
        Route::post('children', 'store')->name('children.store');
        Route::get('children/{child}', 'show')->withTrashed()->name('children.show');
        Route::put('children/{child}', 'update')->name('children.update');
        Route::patch('children/{child}/archive', 'archive')->name('children.archive');
        Route::patch('children/{child}/restore', 'restore')->withTrashed()->name('children.restore');
    });

    Route::middleware('permission:manage guardians')->controller(GuardianController::class)->group(function () {
        Route::get('guardians', 'index')->name('guardians.index');
        Route::post('guardians', 'store')->name('guardians.store');
        Route::put('guardians/{guardian}', 'update')->name('guardians.update');
        Route::patch('guardians/{guardian}/archive', 'archive')->name('guardians.archive');
        Route::patch('guardians/{guardian}/restore', 'restore')->withTrashed()->name('guardians.restore');
    });
    Route::middleware('permission:record measurements')->controller(MeasurementController::class)->group(function () {
        Route::get('measurements/create', 'create')->name('measurements.create');
        Route::post('measurements/preview', 'preview')->name('measurements.preview');
        Route::post('measurements', 'store')->name('measurements.store');
        Route::put('measurements/{measurement}', 'update')->name('measurements.update');
        Route::patch('measurements/{measurement}/archive', 'archive')->name('measurements.archive');
        Route::patch('measurements/{measurement}/restore', 'restore')->withTrashed()->name('measurements.restore');
    });
});

// Administrator area.
Route::middleware(['auth', 'verified', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', AdminDashboardController::class)->name('dashboard');

    // Health worker accounts: deactivated and reactivated, never deleted.
    Route::middleware('permission:manage users')->controller(UserController::class)->group(function () {
        Route::get('users', 'index')->name('users.index');
        Route::post('users', 'store')->name('users.store');
        Route::put('users/{user}', 'update')->name('users.update');
        Route::post('users/{user}/invite', 'resendInvite')->name('users.invite');
        Route::patch('users/{user}/deactivate', 'deactivate')->name('users.deactivate');
        Route::patch('users/{user}/reactivate', 'reactivate')->name('users.reactivate');
    });

    Route::middleware('permission:manage barangays')->controller(BarangayController::class)->group(function () {
        Route::get('barangays', 'index')->name('barangays.index');
        Route::post('barangays', 'store')->name('barangays.store');
        Route::put('barangays/{barangay}', 'update')->name('barangays.update');
        Route::patch('barangays/{barangay}/archive', 'archive')->name('barangays.archive');
        Route::patch('barangays/{barangay}/restore', 'restore')->withTrashed()->name('barangays.restore');
    });

    // Address reference data (Marinduque only): municipality > barangay > purok.
    Route::middleware('permission:manage barangays')->controller(MunicipalityController::class)->group(function () {
        Route::get('municipalities', 'index')->name('municipalities.index');
        Route::post('municipalities', 'store')->name('municipalities.store');
        Route::put('municipalities/{municipality}', 'update')->name('municipalities.update');
        Route::patch('municipalities/{municipality}/archive', 'archive')->name('municipalities.archive');
        Route::patch('municipalities/{municipality}/restore', 'restore')->withTrashed()->name('municipalities.restore');
    });

    Route::middleware('permission:manage barangays')->controller(PurokController::class)->group(function () {
        Route::get('puroks', 'index')->name('puroks.index');
        Route::post('puroks', 'store')->name('puroks.store');
        Route::put('puroks/{purok}', 'update')->name('puroks.update');
        Route::patch('puroks/{purok}/archive', 'archive')->name('puroks.archive');
        Route::patch('puroks/{purok}/restore', 'restore')->withTrashed()->name('puroks.restore');
    });

    // The five status codes are fixed: view and edit only.
    Route::middleware('permission:manage status settings')->controller(StatusController::class)->group(function () {
        Route::get('statuses', 'index')->name('statuses.index');
        Route::put('statuses/{status}', 'update')->name('statuses.update');
    });

    // One WHO row per sex per month: edit or reset, never add or archive.
    Route::middleware('permission:manage who standards')->controller(StandardController::class)->group(function () {
        Route::get('standards', 'index')->name('standards.index');
        Route::post('standards/reset-all', 'resetAll')->name('standards.reset-all');
        Route::put('standards/{standard}', 'update')->name('standards.update');
        Route::patch('standards/{standard}/reset', 'reset')->name('standards.reset');
    });
});

require __DIR__.'/settings.php';
