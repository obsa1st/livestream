<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Competition extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'short_name',
        'type',
        'season',
        'points_win',
        'points_draw',
        'points_loss',
        'status',
    ];

    public function fixtures()
    {
        return $this->hasMany(Fixture::class);
    }
}
