<?php

namespace App\Notifications;

use App\Mail\InviteMail;
use App\Models\User;
use Illuminate\Notifications\Notification;

/**
 * The one email a new health worker receives: verify the email and set a password
 * through a signed, 72-hour, single-use link. Replaces Fortify's verification email.
 */
class HealthWorkerInvite extends Notification
{
    public function __construct(public ?User $invitedBy = null) {}

    /**
     * @return list<string>
     */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): InviteMail
    {
        return (new InviteMail($notifiable, $this->invitedBy, $notifiable->inviteUrl()))
            ->to($notifiable->email);
    }
}
