# PitchControl — Football Match Control System

A full-stack Football Match Control System built with **React**, **Laravel**, **MySQL**, and **Socket.IO** for managing competitions, teams, players, referees, lineups, live match clocks, match events, real-time scoreboards, automatic league standings, and PDF/Excel match reports.

## Architecture

```
project/
├── backend/     # Laravel 11 REST API + Sanctum Auth + RBAC + MySQL + DomPDF/CSV Reports
├── realtime/    # Node.js + Socket.IO real-time broadcast server
└── frontend/    # React 18 + Vite + TailwindCSS SPA
```

### Real-Time Data Flow
1. Referee or Team Manager performs an action via the React UI -> Laravel API (`POST /api/fixtures/{id}/control`, `/events`, `/lineups`).
2. Laravel persists the change in MySQL, recomputes match clock / scores / standings, and sends an authenticated internal POST to `realtime` (`POST /internal/broadcast`).
3. Socket.IO broadcasts `match_updated`, `lineup_updated`, and `standings_updated` to connected React clients in real time.

## Setup Instructions

### 1. MySQL Database
Create a MySQL database named `football_match_control`:
```sql
CREATE DATABASE football_match_control CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend (Laravel API)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000
```

### 3. Real-Time Server (Socket.IO)
```bash
cd realtime
npm install
cp .env.example .env
npm start
```
Runs on `http://localhost:6001`.

### 4. Frontend (React + Vite)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Runs on `http://localhost:5173`.

## Seeded Demo Accounts
All seeded accounts use password: `password`

| Role | Email | Capabilities |
| :--- | :--- | :--- |
| **Admin** | `admin@fmcs.test` | Full management of competitions, teams, players, referees, fixtures, users |
| **Referee** | `referee@fmcs.test` | Start/pause/halftime/end match, stoppage time, record/delete live events |
| **Team Manager** | `manager@fmcs.test` | Manage assigned team squad and submit matchday lineups |
| **Public Viewer** | `viewer@fmcs.test` | Read-only access to live scoreboard, standings, and match reports |
