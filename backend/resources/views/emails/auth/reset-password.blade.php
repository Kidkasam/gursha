@extends('emails.layouts.gursha')

@section('title', 'Reset your Gursha password')
@section('preheader', "Reset your Gursha password — this link expires in {$expireMinutes} minutes.")
@section('badge', 'Account Security')

@section('content')
    <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:800;line-height:1.25;color:#0F172A;letter-spacing:-0.01em;">
        Reset your password
    </h1>

    <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#334155;">
        Selam <strong>{{ $recipientName }}</strong>,
    </p>

    <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#475569;">
        We received a request to reset the password for your Gursha account{!! $recipientEmail !== '' ? ' (<span style="color:#0F172A;font-weight:600;">'.e($recipientEmail).'</span>)' : '' !!}.
        Click the button below to choose a new password:
    </p>

    {{-- Bulletproof CTA Button --}}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">
        <tr>
            <td align="center" bgcolor="#10B981" style="border-radius:10px;">
                <a href="{{ $resetUrl }}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:800;color:#022C22;text-decoration:none;border-radius:10px;background-color:#10B981;">
                    Reset Password &rarr;
                </a>
            </td>
        </tr>
    </table>

    {{-- Security & Expiry Callout --}}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 22px 0;background-color:#F8FAFC;border-left:4px solid #D4AF37;border-radius:0 8px 8px 0;">
        <tr>
            <td style="padding:14px 16px;">
                <p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#0F172A;font-weight:700;">
                    Expires in {{ $expireMinutes }} minutes · One-time use
                </p>
                <p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#475569;">
                    For your security, Gursha will never ask for your password, OTP code, or reset link over phone, Telegram, or email.
                </p>
                <p style="margin:0;font-size:13px;line-height:1.5;color:#475569;">
                    If you did not request a password reset, you can safely ignore this email — your password has not changed.
                </p>
            </td>
        </tr>
    </table>

    {{-- Fallback Copy-Paste Link --}}
    <div style="padding-top:16px;border-top:1px solid #E2E8F0;">
        <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#64748B;">
            Button not working? Copy and paste this link into your browser:
        </p>
        <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">
            <a href="{{ $resetUrl }}" target="_blank" rel="noopener noreferrer" style="color:#059669;text-decoration:underline;">{{ $resetUrl }}</a>
        </p>
    </div>
@endsection

@section('footer_links')
    <a href="{{ $loginUrl }}" style="color:#059669;text-decoration:none;font-weight:600;">Sign In</a>
    <span style="color:#CBD5E1;margin:0 6px;">&bull;</span>
    <a href="{{ $supportUrl }}" style="color:#475569;text-decoration:none;">Help &amp; Support</a>
    <span style="color:#CBD5E1;margin:0 6px;">&bull;</span>
    <a href="{{ $privacyUrl }}" style="color:#475569;text-decoration:none;">Privacy Policy</a>
@endsection
