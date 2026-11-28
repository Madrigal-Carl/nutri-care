<?php

use App\Mail\InviteMail;
use App\Models\Barangay;
use App\Models\User;
use App\Notifications\HealthWorkerInvite;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

function pendingWorker(): User
{
    $barangay = Barangay::factory()->create(['name' => 'San Isidro']);

    return User::factory()->healthWorker($barangay)->unverified()->create([
        'name' => 'Liza Navarro',
        'email' => 'liza@nutricare.test',
    ]);
}

describe('invite email', function () {
    it('sends one invite naming the inviter, role, barangay and a signed 72-hour link', function () {
        Notification::fake();
        $admin = User::factory()->admin()->create(['name' => 'Paolo Reyes']);
        $worker = pendingWorker();

        $worker->notify(new HealthWorkerInvite($admin));

        Notification::assertSentToTimes($worker, HealthWorkerInvite::class, 1);
        Notification::assertSentTo($worker, HealthWorkerInvite::class, function (HealthWorkerInvite $invite) use ($worker) {
            $mail = $invite->toMail($worker);

            expect($mail)->toBeInstanceOf(InviteMail::class);
            $mail->assertHasSubject('You’re invited to NutriCare: verify your email');
            $mail->assertSeeInHtml('Paolo Reyes');
            $mail->assertSeeInHtml('Brgy. San Isidro');
            $mail->assertSeeInHtml('/account/setup/'.$worker->id);
            $mail->assertSeeInHtml('expires in 72 hours');

            return true;
        });
    });

    it('replaces the default verification email with the invite', function () {
        Notification::fake();
        $worker = pendingWorker();

        $worker->sendEmailVerificationNotification();

        Notification::assertSentTo($worker, HealthWorkerInvite::class);
    });
});

describe('account setup page', function () {
    it('shows the setup form for a valid link', function () {
        $worker = pendingWorker();

        $this->get($worker->inviteUrl())
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/setup-account')
                ->where('expired', false)
                ->where('name', 'Liza Navarro')
                ->where('email', 'liza@nutricare.test')
                ->where('barangay', 'San Isidro'));
    });

    it('sets the password and verifies the email in one request, then the user can log in', function () {
        $worker = pendingWorker();

        $response = $this->post($worker->inviteUrl(), ['password' => 'secret123', 'password_confirmation' => 'secret123']);

        $response->assertRedirect(route('login'))->assertSessionHas('status', 'Email verified. You can log in now.');
        $worker->refresh();
        expect(Hash::check('secret123', $worker->password))->toBeTrue()
            ->and($worker->hasVerifiedEmail())->toBeTrue();

        $this->post(route('login.store'), ['email' => 'liza@nutricare.test', 'password' => 'secret123']);
        $this->assertAuthenticatedAs($worker);
    });

    it('requires 8+ characters, a number and a matching confirmation', function (string $password, string $confirmation) {
        $worker = pendingWorker();

        $this->post($worker->inviteUrl(), ['password' => $password, 'password_confirmation' => $confirmation])
            ->assertSessionHasErrors('password');

        expect($worker->fresh()->hasVerifiedEmail())->toBeFalse();
    })->with([
        'too short' => ['abc123', 'abc123'],
        'no number' => ['abcdefghij', 'abcdefghij'],
        'mismatch' => ['secret123', 'secret124'],
    ]);
});

describe('unusable links', function () {
    dataset('broken links', [
        'expired after 72 hours' => [function (User $worker) {
            $url = $worker->inviteUrl();
            $this->travel(73)->hours();

            return $url;
        }],
        'tampered signature' => [fn (User $worker) => preg_replace('/signature=\w+/', 'signature=forged', $worker->inviteUrl())],
        'already used' => [function (User $worker) {
            $worker->markEmailAsVerified();

            return $worker->inviteUrl();
        }],
    ]);

    it('shows the link-expired state', function (Closure $makeUrl) {
        $worker = pendingWorker();
        $url = $makeUrl->call($this, $worker);

        $this->get($url)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/setup-account')
                ->where('expired', true)
                ->missing('email'));
    })->with('broken links');

    it('changes nothing when the form is posted', function (Closure $makeUrl) {
        $worker = pendingWorker();
        $url = $makeUrl->call($this, $worker);
        $passwordBefore = $worker->fresh()->password;

        $this->post($url, ['password' => 'secret123', 'password_confirmation' => 'secret123']);

        expect($worker->fresh()->password)->toBe($passwordBefore);
    })->with('broken links');
});
