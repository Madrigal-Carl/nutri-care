<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * Invite email layout (design/InviteEmail.dc.html).
 */
class InviteMail extends Mailable
{
    public function __construct(
        public User $invitee,
        public ?User $invitedBy,
        public string $setupUrl,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'You’re invited to NutriCare: verify your email');
    }

    public function content(): Content
    {
        return new Content(view: 'mail.invite');
    }
}
