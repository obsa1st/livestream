<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SocketBroadcastService
{
    public function broadcast(string $event, array $payload, ?int $fixtureId = null, ?int $competitionId = null): void
    {
        $url = rtrim(env('REALTIME_SERVER_URL', 'http://localhost:6001'), '/') . '/internal/broadcast';
        $secret = env('REALTIME_INTERNAL_SECRET', 'change-me-super-secret-key');

        // Send after the API response so a slow or sleeping realtime
        // server never makes the referee's button click wait.
        defer(function () use ($url, $secret, $event, $fixtureId, $competitionId, $payload) {
            try {
                Http::connectTimeout(1)
                    ->timeout(2)
                    ->withHeaders(['x-internal-secret' => $secret])
                    ->post($url, [
                        'event' => $event,
                        'fixtureId' => $fixtureId,
                        'competitionId' => $competitionId,
                        'payload' => $payload,
                    ]);
            } catch (\Throwable $e) {
                // Do not fail the primary API transaction if the realtime relay is temporarily offline
                Log::warning('SocketBroadcastService failed: ' . $e->getMessage());
            }
        });
    }
}
