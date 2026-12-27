<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Fixture extends Model
{
    use HasFactory;

    protected $fillable = [
        'competition_id',
        'home_team_id',
        'away_team_id',
        'matchday',
        'round_name',
        'venue',
        'scheduled_at',
        'original_scheduled_at',
        'postponed_at',
        'postpone_message',
        'status',
        'home_score',
        'away_score',
        'started_at',
        'half_started_at',
        'paused_at',
        'elapsed_seconds_at_pause',
        'stoppage_time_first_half',
        'stoppage_time_second_half',
        'ended_at',
        'attendance',
    ];

    protected $appends = ['clock_state'];

    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
            'original_scheduled_at' => 'datetime',
            'postponed_at' => 'datetime',
            'started_at' => 'datetime',
            'half_started_at' => 'datetime',
            'paused_at' => 'datetime',
            'ended_at' => 'datetime',
        ];
    }

    public function competition()
    {
        return $this->belongsTo(Competition::class);
    }

    public function homeTeam()
    {
        return $this->belongsTo(Team::class, 'home_team_id');
    }

    public function awayTeam()
    {
        return $this->belongsTo(Team::class, 'away_team_id');
    }

    public function officials()
    {
        return $this->hasMany(FixtureOfficial::class);
    }

    public function lineups()
    {
        return $this->hasMany(Lineup::class);
    }

    public function events()
    {
        return $this->hasMany(MatchEvent::class)->orderBy('minute')->orderBy('extra_minute')->orderBy('id');
    }

    /**
     * Authoritative match clock state for clients to synchronize live timers.
     */
    public function getClockStateAttribute(): array
    {
        $isRunning = in_array($this->status, ['first_half', 'second_half'], true);
        $baseSeconds = (int) $this->elapsed_seconds_at_pause;

        if ($isRunning && $this->half_started_at) {
            $diff = (int) floor(max(0, $this->half_started_at->diffInSeconds(now(), false)));
            $baseSeconds = (int) $this->elapsed_seconds_at_pause + $diff;
        }

        $period = match ($this->status) {
            'first_half' => '1H',
            'halftime' => 'HT',
            'second_half' => '2H',
            'full_time' => 'FT',
            'paused' => $baseSeconds >= 2700 ? '2H' : '1H',
            default => 'PRE',
        };

        $stoppage = $period === '2H'
            ? (int) $this->stoppage_time_second_half
            : (int) $this->stoppage_time_first_half;

        return [
            'is_running' => $isRunning,
            'elapsed_seconds' => $baseSeconds,
            'current_minute' => (int) floor($baseSeconds / 60) + ($isRunning ? 1 : 0),
            'period' => $period,
            'stoppage_minutes' => $stoppage,
            'server_time' => now()->toIso8601String(),
        ];
    }
}
