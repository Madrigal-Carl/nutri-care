{{-- Invite email (design/InviteEmail.dc.html). Inline styles: email clients ignore stylesheets. --}}
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>You’re invited to NutriCare</title>
</head>
<body style="margin:0; padding:32px 16px; background:#fafafa; font-family:'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif; color:#0a0a0a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; margin:0 auto; background:#ffffff; border:1px solid #e5e5e5; border-radius:12px;">
    <tr>
        <td style="padding:28px 32px 0;">
            <span style="display:inline-block; font-size:16px; font-weight:700; color:#0f766e;">NutriCare</span>
        </td>
    </tr>
    <tr>
        <td style="padding:20px 32px 28px; font-size:15px; line-height:1.6;">
            <p style="margin:0 0 16px;">Hi {{ \Illuminate\Support\Str::before($invitee->name, ' ') }},</p>
            <p style="margin:0 0 16px;">
                {{ $invitedBy?->name ?? 'Your administrator' }} from the Municipal Nutrition Office created a
                <strong>health worker</strong> account for you in NutriCare{!! $invitee->barangay ? ', assigned to <strong>Brgy. '.e($invitee->barangay->name).'</strong>' : '' !!}.
            </p>
            <p style="margin:0 0 24px;">Click the button to verify your email address and set your password. You won’t be able to log in until you do.</p>
            <p style="margin:0 0 24px;">
                <a href="{{ $setupUrl }}" style="display:inline-block; padding:12px 20px; background:#0f766e; color:#ffffff; border-radius:8px; font-weight:600; text-decoration:none;">Verify email and set password</a>
            </p>
            <p style="margin:0 0 16px; font-size:13px; color:#525252;">This link expires in 72 hours and works once. If it expires, ask your administrator to resend the invite.</p>
            <p style="margin:0; font-size:13px; color:#525252;">If the button doesn’t work, copy this address into your browser:<br>
                <a href="{{ $setupUrl }}" style="color:#0f766e; word-break:break-all;">{{ $setupUrl }}</a>
            </p>
        </td>
    </tr>
    <tr>
        <td style="padding:16px 32px; border-top:1px solid #f0f0f0; font-size:12px; color:#525252;">
            NutriCare · Municipal Nutrition Office. You received this because an administrator added your email.
        </td>
    </tr>
</table>
</body>
</html>
