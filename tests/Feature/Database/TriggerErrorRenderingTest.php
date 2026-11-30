<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

beforeEach(function () {
    Route::middleware('web')->post('/_test/trigger', function () {
        DB::statement("SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Measurement date cannot be in the future.'");
    });
});

it('turns a trigger error into a form error under "db"', function () {
    $this->from('/somewhere')->post('/_test/trigger')
        ->assertRedirect('/somewhere')
        ->assertSessionHasErrors(['db' => 'Measurement date cannot be in the future.']);
});

it('answers JSON requests with a 422 and the trigger message', function () {
    $this->postJson('/_test/trigger')
        ->assertUnprocessable()
        ->assertJsonPath('errors.db.0', 'Measurement date cannot be in the future.');
});
