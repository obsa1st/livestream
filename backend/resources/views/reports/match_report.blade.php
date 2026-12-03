<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Match Report - {{ $fixture->homeTeam->name }} vs {{ $fixture->awayTeam->name }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; color: #111827; font-size: 12px; margin: 24px; }
        .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
        .comp { font-size: 11px; text-transform: uppercase; color: #475569; letter-spacing: 1px; }
        .scoreline { font-size: 22px; font-weight: bold; margin: 8px 0; }
        .meta { font-size: 11px; color: #475569; }
        h3 { background: #f1f5f9; padding: 6px 10px; border-left: 4px solid #0f766e; font-size: 13px; margin-top: 18px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
        th { background: #f8fafc; font-weight: bold; }
        .center { text-align: center; }
    </style>
</head>
<body>
    <div class="header">
        <div class="comp">{{ $fixture->competition?->name }} ({{ $fixture->competition?->season }})</div>
        <div class="scoreline">
            {{ $fixture->homeTeam->name }} {{ $fixture->home_score }} - {{ $fixture->away_score }} {{ $fixture->awayTeam->name }}
        </div>
        <div class="meta">
            Status: {{ strtoupper(str_replace('_', ' ', $fixture->status)) }} |
            Venue: {{ $fixture->venue ?? 'TBD' }} |
            Date: {{ $fixture->scheduled_at?->format('Y-m-d H:i') }}
        </div>
    </div>

    <h3>Team Statistics</h3>
    <table>
        <thead>
            <tr>
                <th>Metric</th>
                <th class="center">{{ $fixture->homeTeam->name }}</th>
                <th class="center">{{ $fixture->awayTeam->name }}</th>
            </tr>
        </thead>
        <tbody>
            @foreach($statistics['home'] as $metric => $val)
                <tr>
                    <td>{{ ucwords(str_replace('_', ' ', $metric)) }}</td>
                    <td class="center">{{ $val }}</td>
                    <td class="center">{{ $statistics['away'][$metric] }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <h3>Match Officials</h3>
    <table>
        <thead>
            <tr>
                <th>Role</th>
                <th>Official</th>
                <th>License</th>
            </tr>
        </thead>
        <tbody>
            @forelse($fixture->officials as $official)
                <tr>
                    <td>{{ ucwords(str_replace('_', ' ', $official->role)) }}</td>
                    <td>{{ $official->referee?->name }}</td>
                    <td>{{ $official->referee?->license_level }}</td>
                </tr>
            @empty
                <tr><td colspan="3">No officials assigned.</td></tr>
            @endforelse
        </tbody>
    </table>

    <h3>Match Events Timeline</h3>
    <table>
        <thead>
            <tr>
                <th>Min</th>
                <th>Period</th>
                <th>Event</th>
                <th>Team</th>
                <th>Player</th>
                <th>Assist / Sub Out</th>
            </tr>
        </thead>
        <tbody>
            @forelse($fixture->events as $event)
                <tr>
                    <td>{{ $event->minute }}{{ $event->extra_minute > 0 ? '+' . $event->extra_minute : '' }}'</td>
                    <td>{{ $event->period }}</td>
                    <td>{{ ucwords(str_replace('_', ' ', $event->event_type)) }}</td>
                    <td>{{ $event->team?->short_code ?? '-' }}</td>
                    <td>{{ $event->player?->full_name ?? $event->notes ?? '-' }}</td>
                    <td>{{ $event->assistPlayer?->full_name ?? '-' }}</td>
                </tr>
            @empty
                <tr><td colspan="6">No events recorded.</td></tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>
