<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FixtureOfficial extends Model
{
    use HasFactory;

    protected $fillable = [
        'fixture_id',
        'referee_id',
        'role',
    ];

    public function fixture()
    {
        return $this->belongsTo(Fixture::class);
    }

    public function referee()
    {
        return $this->belongsTo(Referee::class);
    }
}
