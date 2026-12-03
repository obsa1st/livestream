<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Player;
use App\Models\RegistrationWindow;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PlayerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Player::with('team')->orderBy('team_id')->orderBy('squad_number');

        if ($request->filled('team_id')) {
            $query->where('team_id', $request->integer('team_id'));
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'team_manager') {
            $window = RegistrationWindow::current();
            if (!$window->is_currently_open) {
                return response()->json([
                    'message' => 'Player registration is currently closed by Admin.',
                    'registration_window' => $window,
                ], 403);
            }
        }

        $data = $request->validate([
            'team_id' => ['required', 'exists:teams,id'],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'squad_number' => [
                'required',
                'integer',
                'min:1',
                'max:99',
                Rule::unique('players', 'squad_number')->where('team_id', $request->input('team_id')),
            ],
            'position' => ['required', 'in:GK,DEF,MID,FWD'],
            'nationality' => ['nullable', 'string', 'max:80'],
            'date_of_birth' => ['nullable', 'date'],
            'is_active' => ['boolean'],
        ], [
            'squad_number.unique' => 'This squad number is already assigned to another player on this team.',
        ]);

        if ($user->role === 'team_manager' && (int) $user->team_id !== (int) $data['team_id']) {
            return response()->json(['message' => 'You can only manage players for your assigned team.'], 403);
        }

        $player = Player::create($data);

        return response()->json($player->load('team'), 201);
    }

    public function update(Request $request, Player $player): JsonResponse
    {
        $user = $request->user();
        if ($user->role === 'team_manager' && (int) $user->team_id !== (int) $player->team_id) {
            return response()->json(['message' => 'You can only manage players for your assigned team.'], 403);
        }

        $data = $request->validate([
            'first_name' => ['sometimes', 'string', 'max:100'],
            'last_name' => ['sometimes', 'string', 'max:100'],
            'squad_number' => [
                'sometimes',
                'integer',
                'min:1',
                'max:99',
                Rule::unique('players', 'squad_number')
                    ->where('team_id', $player->team_id)
                    ->ignore($player->id),
            ],
            'position' => ['sometimes', 'in:GK,DEF,MID,FWD'],
            'nationality' => ['nullable', 'string', 'max:80'],
            'date_of_birth' => ['nullable', 'date'],
            'is_active' => ['boolean'],
        ], [
            'squad_number.unique' => 'This squad number is already assigned to another player on this team.',
        ]);

        $player->update($data);

        return response()->json($player->load('team'));
    }

    public function destroy(Request $request, Player $player): JsonResponse
    {
        $user = $request->user();
        if ($user->role === 'team_manager' && (int) $user->team_id !== (int) $player->team_id) {
            return response()->json(['message' => 'You can only manage players for your assigned team.'], 403);
        }

        $player->delete();

        return response()->json(['message' => 'Player deleted.']);
    }
}
