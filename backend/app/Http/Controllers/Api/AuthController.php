<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Referee;
use App\Models\Team;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
            'role' => ['nullable', 'in:admin,referee,team_manager,public'],
        ]);

        $login = trim($credentials['email']);
        $query = User::with('team')->where(function ($q) use ($login) {
            $q->where('email', $login)->orWhere('username', $login);
        });

        if (!empty($credentials['role'])) {
            $query->where('role', $credentials['role']);
        }

        $user = $query->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            return response()->json(['message' => 'Invalid credentials.'], 401);
        }

        if ($user->approval_status === 'pending') {
            return response()->json(['message' => 'Your account is pending admin approval.'], 403);
        }

        if ($user->approval_status === 'paused') {
            return response()->json(['message' => 'Your account is temporarily paused by admin.'], 403);
        }

        if ($user->approval_status === 'rejected') {
            return response()->json(['message' => 'Your account registration was rejected by admin.'], 403);
        }

        $token = $user->createToken('fmcs-api-token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required_if:role,team_manager,referee', 'nullable', 'string', 'max:100', 'alpha_dash'],
            'email' => ['required_unless:role,team_manager,referee', 'nullable', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'role' => ['sometimes', 'in:public,team_manager,referee'],
            'team_id' => ['nullable', 'exists:teams,id'],
            'competition_id' => ['required_if:role,team_manager', 'nullable', 'exists:competitions,id'],
            'team_name' => ['required_if:role,team_manager', 'nullable', 'string', 'max:255'],
            'team_short_code' => ['nullable', 'string', 'max:5'],
            'license_level' => ['nullable', 'string', 'max:50'],
            'nationality' => ['nullable', 'string', 'max:80'],
        ]);

        $role = $data['role'] ?? 'public';
        $isTeamManager = $role === 'team_manager';
        $isReferee = $role === 'referee';
        $needsApproval = $isTeamManager || $isReferee;
        $username = !empty($data['username']) ? trim($data['username']) : null;

        if ($needsApproval && $username && User::where('username', $username)->exists()) {
            return response()->json(['message' => 'This username is already taken. Please choose another.'], 422);
        }

        $email = !empty($data['email'])
            ? trim($data['email'])
            : strtolower($username) . ($isReferee ? '@referee.local' : '@team.local');

        if (User::where('email', $email)->exists()) {
            return response()->json(['message' => 'This username or email is already registered.'], 422);
        }

        $teamId = $data['team_id'] ?? null;

        if ($isTeamManager && !$teamId && !empty($data['team_name'])) {
            $teamName = trim($data['team_name']);
            $shortCode = !empty($data['team_short_code'])
                ? strtoupper(trim($data['team_short_code']))
                : strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $teamName), 0, 3) ?: 'TM');

            $team = Team::firstOrCreate(
                ['name' => $teamName],
                [
                    'competition_id' => $data['competition_id'] ?? null,
                    'short_code' => $shortCode,
                    'coach_name' => $data['name'],
                ]
            );
            if (!empty($data['competition_id']) && !$team->competition_id) {
                $team->update(['competition_id' => $data['competition_id']]);
            }
            $teamId = $team->id;
        }

        $user = User::create([
            'name' => $data['name'],
            'username' => $username,
            'email' => $email,
            'password' => Hash::make($data['password']),
            'role' => $role,
            'team_id' => $isTeamManager ? $teamId : null,
            'approval_status' => $needsApproval ? 'pending' : 'approved',
        ]);

        if ($isReferee) {
            Referee::create([
                'user_id' => $user->id,
                'name' => $data['name'],
                'license_level' => !empty($data['license_level']) ? trim($data['license_level']) : 'National',
                'nationality' => !empty($data['nationality']) ? trim($data['nationality']) : null,
                'is_active' => true,
            ]);
        }

        if ($needsApproval) {
            $roleLabel = $isReferee ? 'Referee' : 'Team manager';
            return response()->json([
                'pending_approval' => true,
                'message' => "{$roleLabel} registration submitted. Please wait for admin approval.",
                'user' => $user->load('team', 'refereeProfile'),
            ], 201);
        }

        $token = $user->createToken('fmcs-api-token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user,
        ], 201);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user()->load('team', 'refereeProfile'));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }
}
