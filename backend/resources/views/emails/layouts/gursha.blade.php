<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <title>@yield('title', 'Gursha')</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;-webkit-font-smoothing:antialiased;">
    {{-- Hidden inbox preheader text --}}
    <div style="display:none;font-size:1px;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
        @yield('preheader')
    </div>

    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#F1F5F9;">
        <tr>
            <td align="center" style="padding:32px 16px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:580px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 8px 30px rgba(15,23,42,0.06);">
                    {{-- Obsidian Architectural Brand Header --}}
                    <tr>
                        <td style="background-color:#0B0F17;padding:24px 28px;border-bottom:3px solid #10B981;">
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                                <tr>
                                    <td valign="middle">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td valign="middle" style="padding-right:12px;">
                                                    @php
                                                        $logoPath = resource_path('images/gursha-logo.png');
                                                        $logoSrc = (isset($message) && is_file($logoPath)) ? $message->embed($logoPath) : '';
                                                    @endphp
                                                    @if ($logoSrc !== '')
                                                        <img src="{{ $logoSrc }}" width="44" height="44" alt="Gursha" style="display:block;border:0;outline:none;border-radius:10px;width:44px;height:44px;">
                                                    @endif
                                                </td>
                                                <td valign="middle">
                                                    <div style="font-size:21px;font-weight:800;line-height:1.15;letter-spacing:-0.02em;color:#FFFFFF;">
                                                        Gursha<span style="color:#10B981;">.</span>
                                                        <span style="font-size:13px;font-weight:600;color:#94A3B8;margin-left:4px;">ጉርሻ</span>
                                                    </div>
                                                    <div style="font-size:11px;font-weight:600;color:#D4AF37;letter-spacing:0.04em;margin-top:3px;">
                                                        VERIFIED ATTENTION · ETHIOPIA
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td align="right" valign="middle">
                                        <span style="display:inline-block;padding:5px 10px;border-radius:999px;background-color:#111827;border:1px solid #1F2937;color:#34D399;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
                                            @yield('badge', 'Security')
                                        </span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    {{-- Main Card Content --}}
                    <tr>
                        <td style="padding:32px 28px 28px 28px;">
                            @yield('content')
                        </td>
                    </tr>

                    {{-- Footer --}}
                    <tr>
                        <td style="background-color:#F8FAFC;padding:20px 28px;border-top:1px solid #E2E8F0;text-align:center;">
                            <p style="margin:0 0 8px 0;font-size:12px;font-weight:700;color:#334155;">
                                Gursha · ጉርሻ <span style="color:#94A3B8;font-weight:500;">· Addis Ababa, Ethiopia</span>
                            </p>
                            <p style="margin:0 0 10px 0;font-size:12px;color:#64748B;">
                                @yield('footer_links')
                            </p>
                            <p style="margin:0;font-size:11px;color:#94A3B8;">
                                © {{ date('Y') }} Gursha. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
