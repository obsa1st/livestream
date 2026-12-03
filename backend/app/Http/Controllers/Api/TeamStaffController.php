<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Team;
use App\Models\TeamStaff;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeamStaffController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = TeamStaff::with('team')->orderBy('team_id')->orderBy('role');

        if ($request->filled('team_id')) {
            $query->where('team_id', $request->integer('team_id'));
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'team_id' => ['required', 'exists:teams,id'],
            'name' => ['required', 'string', 'max:255'],
            'role' => ['required', 'in:head_coach,assistant_coach,goalkeeper_coach,fitness_coach,physiotherapist,team_doctor,analyst'],
            'nationality' => ['nullable', 'string', 'max:80'],
        ]);

        if ($user->role === 'team_manager' && (int) $user->team_id !== (int) $data['team_id']) {
            return response()->json(['message' => 'You can only manage staff for your assigned team.'], 403);
        }

        $staff = TeamStaff::create($data);

        if ($data['role'] === 'head_coach') {
            Team::where('id', $data['team_id'])->update(['coach_name' => $data['name']]);
        }

        return response()->json($staff->load('team'), 201);
    }

    public function destroy(Request $request, TeamStaff $teamStaff): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'team_manager' && (int) $user->team_id !== (int) $teamStaff->team_id) {
            return response()->json(['message' => 'You can only manage staff for your assigned team.'], 403);
        }

        $teamStaff->delete();

        return response()->json(['message' => 'Staff member removed.']);
    }
}
