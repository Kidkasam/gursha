@extends('emails.layouts.gursha')

@section('title', $subjectLine)
@section('preheader', $preheaderText)
@section('badge', $badge)

@section('content')
    <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:800;line-height:1.25;color:#0F172A;letter-spacing:-0.01em;">
        {{ $headline }}
    </h1>

    <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#334155;">
        Selam <strong>{{ $recipientName }}</strong>,
    </p>

    <p style="margin:0 0 22px 0;font-size:15px;line-height:1.6;color:#475569;">
        {{ $intro }}
    </p>

    @if (! empty($details))
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 22px 0;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
            @foreach ($details as $label => $value)
                <tr>
                    <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#64748B;text-transform:uppercase;letter-spacing:0.04em;border-bottom:1px solid #E2E8F0;">
                        {{ $label }}
                    </td>
                    <td align="right" style="padding:10px 14px;font-size:13px;font-weight:700;color:#0F172A;border-bottom:1px solid #E2E8F0;">
                        {{ $value }}
                    </td>
                </tr>
            @endforeach
        </table>
    @endif

    @if (! empty($ctaUrl) && ! empty($ctaLabel))
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px 0;">
            <tr>
                <td align="center" bgcolor="#10B981" style="border-radius:10px;">
                    <a href="{{ $ctaUrl }}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:800;color:#022C22;text-decoration:none;border-radius:10px;background-color:#10B981;">
                        {{ $ctaLabel }} &rarr;
                    </a>
                </td>
            </tr>
        </table>
    @endif

    @if (! empty($calloutTitle) || ! empty($calloutBody))
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 20px 0;background-color:#F8FAFC;border-left:4px solid #D4AF37;border-radius:0 8px 8px 0;">
            <tr>
                <td style="padding:14px 16px;">
                    @if (! empty($calloutTitle))
                        <p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#0F172A;font-weight:700;">
                            {{ $calloutTitle }}
                        </p>
                    @endif
                    @if (! empty($calloutBody))
                        <p style="margin:0;font-size:13px;line-height:1.5;color:#475569;">
                            {{ $calloutBody }}
                        </p>
                    @endif
                </td>
            </tr>
        </table>
    @endif

    @if (! empty($ctaUrl))
        <div style="padding-top:16px;border-top:1px solid #E2E8F0;">
            <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#64748B;">
                Button not working? Copy and paste this link into your browser:
            </p>
            <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">
                <a href="{{ $ctaUrl }}" target="_blank" rel="noopener noreferrer" style="color:#059669;text-decoration:underline;">{{ $ctaUrl }}</a>
            </p>
        </div>
    @endif
@endsection

@section('footer_links')
    <a href="{{ $loginUrl }}" style="color:#059669;text-decoration:none;font-weight:600;">Gursha Dashboard</a>
    <span style="color:#CBD5E1;margin:0 6px;">&bull;</span>
    <a href="{{ $supportUrl }}" style="color:#475569;text-decoration:none;">Help &amp; Support</a>
    <span style="color:#CBD5E1;margin:0 6px;">&bull;</span>
    <a href="{{ $privacyUrl }}" style="color:#475569;text-decoration:none;">Privacy Policy</a>
@endsection
