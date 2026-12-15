<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Team extends Model
{
    use HasFactory;

    protected $fillable = [
        'competition_id',
        'name',
        'short_code',
        'city',
        'stadium',
        'coach_name',
        'logo_url',
    ];

    public function competition()
    {
        return $this->belongsTo(Competition::class);
    }

    public function players()
    {
        return $this->hasMany(Player::class)->orderBy('squad_number');
    }

    public function staff()
    {
        return $this->hasMany(TeamStaff::class)->orderBy('role');
    }

    public function homeFixtures()
    {
        return $this->hasMany(Fixture::class, 'home_team_id');
    }

    public function awayFixtures()
    {
        return $this->hasMany(Fixture::class, 'away_team_id');
    }
}
