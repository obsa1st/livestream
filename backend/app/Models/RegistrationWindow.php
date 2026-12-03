<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RegistrationWindow extends Model
{
    protected $fillable = [
        'is_open',
        'starts_at',
        'ends_at',
    ];

    protected $appends = ['is_currently_open'];

    protected function casts(): array
    {
        return [
            'is_open' => 'boolean',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public static function current(): self
    {
        return self::first() ?? self::create(['is_open' => true]);
    }

    public function getIsCurrentlyOpenAttribute(): bool
    {
        if (!$this->is_open) {
            return false;
        }
        if ($this->starts_at && now()->lt($this->starts_at)) {
            return false;
        }
        if ($this->ends_at && now()->gt($this->ends_at)) {
            return false;
        }
        return true;
    }
}
