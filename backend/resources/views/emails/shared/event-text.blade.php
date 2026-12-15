Gursha · ጉርሻ ({{ $badge }})
==================================================

{{ $headline }}

Selam {{ $recipientName }},

{{ $intro }}
@if (! empty($details))

@foreach ($details as $label => $value)
- {{ $label }}: {{ $value }}
@endforeach
@endif
@if (! empty($ctaUrl))

{{ $ctaLabel ?? 'Open Gursha' }}:
{!! $ctaUrl !!}
@endif
@if (! empty($calloutTitle) || ! empty($calloutBody))

{{ $calloutTitle }}
{{ $calloutBody }}
@endif

Help & Support: {{ $supportUrl }}
Privacy Policy: {{ $privacyUrl }}
