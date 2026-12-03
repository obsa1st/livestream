<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeamStaff extends Model
{
    use HasFactory;

    protected $table = 'team_staff';

    protected $fillable = [
        'team_id',
        'name',
        'role',
        'nationality',
    ];

    public function team()
    {
        return $this->belongsTo(Team::class);
    }
}
