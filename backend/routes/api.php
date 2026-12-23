<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CompetitionController;
use App\Http\Controllers\Api\FixtureController;
use App\Http\Controllers\Api\LineupController;
use App\Http\Controllers\Api\LiveMatchController;
use App\Http\Controllers\Api\PlayerController;
use App\Http\Controllers\Api\RefereeController;
use App\Http\Controllers\Api\RegistrationWindowController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\StandingsController;
use App\Http\Controllers\Api\TeamController;
use App\Http\Controllers\Api\TeamStaffController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// Public Authentication
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/register', [AuthController::class, 'register']);

// Public Read-Only Endpoints (Public Viewer + All Roles)
Route::get('/competitions', [CompetitionController::class, 'index']);
Route::get('/competitions/{competition}', [CompetitionController::class, 'show']);
Route::get('/competitions/{competition}/standings', [StandingsController::class, 'show']);

Route::get('/teams', [TeamController::class, 'index']);
Route::get('/teams/{team}', [TeamController::class, 'show']);
Route::get('/players', [PlayerController::class, 'index']);
Route::get('/registration-window', [RegistrationWindowController::class, 'show']);
Route::get('/team-staff', [TeamStaffController::class, 'index']);
Route::get('/referees', [RefereeController::class, 'index']);

Route::get('/fixtures', [FixtureController::class, 'index']);
Route::get('/fixtures/{fixture}', [FixtureController::class, 'show']);
Route::get('/fixtures/{fixture}/lineups', [LineupController::class, 'index']);
Route::get('/fixtures/{fixture}/report', [ReportController::class, 'show']);
Route::get('/fixtures/{fixture}/report/pdf', [ReportController::class, 'exportPdf']);
Route::get('/fixtures/{fixture}/report/excel', [ReportController::class, 'exportExcel']);

// Authenticated Routes
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // Team Manager & Admin: Lineup, Squad & Coaching Staff Management
    Route::middleware('role:admin,team_manager')->group(function () {
        Route::post('/fixtures/{fixture}/lineups', [LineupController::class, 'saveTeamLineup']);
        Route::post('/players', [PlayerController::class, 'store']);
        Route::put('/players/{player}', [PlayerController::class, 'update']);
        Route::delete('/players/{player}', [PlayerController::class, 'destroy']);
        Route::post('/team-staff', [TeamStaffController::class, 'store']);
        Route::delete('/team-staff/{teamStaff}', [TeamStaffController::class, 'destroy']);
    });

    // Referee & Admin: Live Match Control & Event Recording
    Route::middleware('role:admin,referee')->group(function () {
        Route::post('/fixtures/{fixture}/control', [LiveMatchController::class, 'control']);
        Route::post('/fixtures/{fixture}/events', [LiveMatchController::class, 'recordEvent']);
        Route::delete('/fixtures/{fixture}/events/{event}', [LiveMatchController::class, 'deleteEvent']);
    });

    // Admin Only: Full System Administration
    Route::middleware('role:admin')->group(function () {
        Route::apiResource('users', UserController::class)->except(['show']);
        Route::post('/users/{user}/approve', [UserController::class, 'approve']);
        Route::post('/users/{user}/pause', [UserController::class, 'pause']);
        Route::post('/users/{user}/reject', [UserController::class, 'reject']);
        Route::put('/registration-window', [RegistrationWindowController::class, 'update']);
        Route::apiResource('competitions', CompetitionController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('teams', TeamController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('referees', RefereeController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('fixtures', FixtureController::class)->only(['store', 'update', 'destroy']);
        Route::post('/fixtures/{fixture}/postpone', [FixtureController::class, 'postpone']);
        Route::post('/fixtures/{fixture}/officials', [FixtureController::class, 'assignOfficials']);
    });
});
