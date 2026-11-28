<?php

use App\Models\Barangay;
use App\Models\Child;
use App\Models\ChildLatestStatus;
use App\Models\Guardian;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Two barangays, each with a health worker and one child.
 *
 * @return array{workerA: User, workerB: User, childA: Child, childB: Child}
 */
function twoBarangays(): array
{
    $graph = [];

    foreach (['A', 'B'] as $key) {
        $barangay = Barangay::factory()->create();
        $worker = User::factory()->healthWorker($barangay)->create();
        $guardian = Guardian::factory()->create(['barangay_id' => $barangay->id]);
        $graph["worker{$key}"] = $worker;
        $graph["child{$key}"] = Child::factory()->create(['guardian_id' => $guardian->id, 'registered_by' => $worker->id]);
    }

    return $graph;
}

it('stops health worker A from viewing, updating, archiving, restoring or measuring a child of barangay B', function () {
    ['workerA' => $workerA, 'childA' => $childA, 'childB' => $childB] = twoBarangays();

    foreach (['view', 'update', 'delete', 'restore', 'measure'] as $ability) {
        expect($workerA->can($ability, $childB))->toBeFalse("{$ability} on another barangay's child")
            ->and($workerA->can($ability, $childA))->toBeTrue("{$ability} on own child");
    }
});

it('stops health worker A from managing a guardian of barangay B', function () {
    ['workerA' => $workerA, 'childA' => $childA, 'childB' => $childB] = twoBarangays();

    foreach (['view', 'update', 'delete', 'restore'] as $ability) {
        expect($workerA->can($ability, $childB->guardian))->toBeFalse()
            ->and($workerA->can($ability, $childA->guardian))->toBeTrue();
    }
});

it('gives admins no access to child or guardian records (they see them through reports only)', function () {
    ['childA' => $childA] = twoBarangays();
    $admin = User::factory()->admin()->create();

    expect($admin->can('view', $childA))->toBeFalse()
        ->and($admin->can('update', $childA->guardian))->toBeFalse()
        ->and($admin->can('create', Child::class))->toBeFalse();
});

it('lists only the health worker\'s own barangay', function () {
    ['workerA' => $workerA, 'childA' => $childA] = twoBarangays();

    expect(Child::visibleTo($workerA)->pluck('id')->all())->toBe([$childA->id])
        ->and(Guardian::visibleTo($workerA)->pluck('id')->all())->toBe([$childA->guardian_id])
        ->and(ChildLatestStatus::visibleTo($workerA)->pluck('child_id')->all())->toBe([$childA->id]);
});

it('shares the user\'s role, permissions, barangay and overdue count with every page', function () {
    ['workerA' => $workerA] = twoBarangays();

    $this->actingAs($workerA)->get('/dashboard')
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user.roles', ['health_worker'])
            ->where('auth.user.barangay.name', $workerA->barangay->name)
            ->has('auth.user.permissions', 5)
            ->where('overdueCount', 0));
});
