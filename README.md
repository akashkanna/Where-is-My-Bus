# Where Is My Bus

A bus route tracking and transit management application with a Passenger/Driver frontend (web and Android APK via Capacitor), a separate Admin portal, and a PHP 8 / MySQL REST API backend.

## Features

- **Stop & Bus Search (`/`):** Search buses by start/destination stops, bus number, route name, or route code, with recent search history and live active-trip indicators.
- **Route Details & Morning / Evening Session Switcher (`/bus/:busReference`):**
  - **Morning Pickup / Evening Drop** segmented toggle that defaults to the active live trip's `service_period` and switches between forward (`routeStops`) and reversed (`Evening Drop`) stop order and schedules.
  - **Live Status Summary Card:** Shows the next stop (or `Status: Not Started`), `On Time` badge when active, driver name, and fresh GPS timestamp (`GPS updated at ...` or `Waiting for fresh GPS`).
  - **Stop Timeline & Alerts:** Tracks passed stops, shows an animated `Start` badge during live trips, renders stop-level **driver alerts** inline, and links to the live GPS coordinates on OpenStreetMap.
  - **Crowdsourced "Inside bus" Control:** Floating passenger boarding switch (`Inside bus`) using device geolocation to confirm boarding status.
- **Driver Dashboard (`/driver/login`, `/driver`):** Select an available bus, start/end Morning Pickup or Evening Drop trips, stream live GPS updates, mark stops passed, and broadcast quick or custom passenger alerts.
- **Admin Portal (`/admin/login`, `/admin`):** Manage stops, ordered routes, buses, and driver accounts scoped to an organization.

## Tech Stack

- **Frontend (`user-driver/`, `admin/`):** React 18, TypeScript, Vite 6, Tailwind CSS, React Router v7
- **Mobile Wrapper (`user-driver/android/`):** Capacitor 7 (`CapacitorHttp` enabled, cleartext HTTP allowed for local/LAN dev)
- **Backend (`backend/`):** PHP 8.1+ REST API with PDO, HTTP-only session cookies, CSRF protection, and MySQL 8 / MariaDB

## Folder Structure

```text
bus-tracker-web-app/
├── user-driver/             # Passenger & Driver React app
│   ├── src/                 # Pages, components, hooks, context, API client
│   ├── dist/                # Built web assets (webDir for Capacitor)
│   └── android/             # Capacitor Android project (Gradle + APK output)
├── admin/                   # Admin React portal
│   └── src/                 # Admin layout & management pages
├── backend/                 # PHP REST API & database files
│   ├── api/                 # Endpoints (auth, buses, drivers, live-trips, routes, stops, search)
│   ├── config/              # Database & CORS configuration
│   ├── controllers/         # Request controllers
│   ├── database/            # schema.sql and SQL migrations
│   ├── middleware/          # Auth, CSRF, and organization scoping
│   ├── models/              # PDO data models
│   └── scripts/             # CLI tools (create-admin.php)
├── scripts/                 # Build tooling (build-apk.mjs)
├── capacitor.config.ts      # Capacitor config (com.whereismybus.app)
├── vite.config.js           # Shared Vite config & /api dev proxy
├── .env.example             # Environment variable template
└── RUNNING_THE_PROJECT.md   # Detailed Windows/PowerShell setup guide
```

## Running Locally (Web Development)

See [RUNNING_THE_PROJECT.md](./RUNNING_THE_PROJECT.md) for full Windows/PowerShell instructions. Quick start:

1. **Create `.env` and set up MySQL:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Start MySQL (e.g., via XAMPP), import `backend/database/schema.sql`, create an organization row, and create an admin with `backend/scripts/create-admin.php`.

2. **Load DB environment variables & start the PHP API on `0.0.0.0:8000`:**
   ```powershell
   $env:DB_HOST = '127.0.0.1'; $env:DB_PORT = '3306'; $env:DB_NAME = 'bus_tracker'; $env:DB_USER = 'root'; $env:DB_PASS = ''
   $sessionDir = Join-Path $env:TEMP 'bus-tracker-php-sessions'
   New-Item -ItemType Directory -Force -Path $sessionDir | Out-Null
   & 'C:\xampp\php\php.exe' -d "session.save_path=$sessionDir" -S 0.0.0.0:8000 -t backend
   ```
   *(On Linux/macOS: `php -S 0.0.0.0:8000 -t backend`)*

3. **Install dependencies & start Vite frontends (leave `VITE_API_BASE_URL` unset in `.env`):**
   ```powershell
   npm ci
   npm run dev          # User/Driver app -> http://127.0.0.1:5173/ (Driver: /driver/login)
   npm run dev:admin    # Admin app       -> http://127.0.0.1:5174/admin/login
   ```
   Vite proxies `/api` requests automatically to `http://127.0.0.1:8000`.

## Building & Installing the Android APK (Capacitor)

`user-driver/src/services/api.ts` reads `VITE_API_BASE_URL` at build time:

1. **Configure `VITE_API_BASE_URL` in root `.env`:**
   - **Android Emulator:** Leave commented/empty (defaults to `http://10.0.2.2:8000`) or set `VITE_API_BASE_URL=http://10.0.2.2:8000`.
   - **Physical Android phone over Wi-Fi / LAN:** Find your PC's IPv4 address (`ipconfig`), ensure PHP is running on `0.0.0.0:8000` (port `8000` allowed in Windows Firewall), and set:
     ```env
     VITE_API_BASE_URL=http://<YOUR_PC_LAN_IP>:8000
     ```
   - **Production live server:**
     ```env
     VITE_API_BASE_URL=https://<YOUR_LIVE_API_DOMAIN>
     ```

2. **Build & sync the Android Debug APK:**
   ```powershell
   npm run build:apk
   ```
   This builds `user-driver/dist`, runs `npx cap sync android`, configures JDK 21 & Android SDK 35, and runs Gradle `assembleDebug`.

3. **Locate the generated APK:**
   ```text
   user-driver/android/app/build/outputs/apk/debug/app-debug.apk
   ```

4. **Install & test on an Android phone:**
   - **Via USB (`adb`):**
     ```powershell
     & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r user-driver/android/app/build/outputs/apk/debug/app-debug.apk
     ```
   - **Via file transfer:** Copy `app-debug.apk` to your phone and open it to install (enable *Install unknown apps* if prompted).
   - **Grant Location permissions:** Allow **Location** permission when prompted (or in **Settings → Apps → Where is my bus → Permissions → Location**) so Driver live GPS tracking and passenger **Inside bus** verification work properly.

## Upgrade a Legacy Database

Back up `bus_tracker` before upgrading. From a MySQL client opened at the repository root, run each pending migration in order:

```sql
source backend/database/migrations/001_simplify_transit.sql
source backend/database/migrations/002_unique_stop_names.sql
source backend/database/migrations/003_driver_accounts.sql
source backend/database/migrations/004_live_bus_trips.sql
source backend/database/migrations/005_driver_profiles.sql
```

- Migration `001` copies legacy admin password hashes into accounts named `admin-<old-user-id>` and preserves existing morning and evening stop times.
- Migration `002` requires stop names to be unique within each organization; resolve duplicates before retrying if it fails.
- Migration `003` creates driver accounts; migration `005` adds driver name and phone number (editable under **Admin → Drivers → Edit**).
- Migration `004` adds `bus_live_trips` for active trips, GPS coordinates, passed stop counts, and passenger alerts.

## API Endpoints

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/stops.php` | Public stop list |
| `GET` | `/api/search.php?from=<stop-id>&to=<stop-id>` | Public route search |
| `GET` | `/api/routes.php[?id=<route-id>]` | Public routes and route details |
| `GET` | `/api/buses.php[?id=<bus-id> or ?number=<bus-number> or ?registration_number=<reg>]` | Public bus information |
| `GET` | `/api/live-trips.php` | Public active trip status, latest GPS, and alert |
| `POST` | `/api/auth.php?action=login` | Admin ID/password |
| `POST` | `/api/auth.php?action=driver-login` | Driver ID/password |
| `GET` | `/api/auth.php?action=me` | Current session & CSRF token |
| `POST` | `/api/auth.php?action=logout` | Admin or driver session + CSRF token |
| `GET` | `/api/live-trips.php?action=mine[&bus_id=<bus-id>]` | Available buses, selected bus route, and current trip |
| `POST` | `/api/live-trips.php?action=start\|location\|progress\|alert\|end` | Driver trip controls + CSRF token |
| `GET`, `POST`, `PUT`, `DELETE` | `/api/drivers.php[?id=<driver-account-id>]` | Admin driver management (writes require CSRF) |
| `POST`, `PUT`, `DELETE` | `/api/buses.php[?id=<bus-id>]` | Admin + CSRF token |
| `POST`, `PUT`, `DELETE` | `/api/routes.php[?id=<route-id>]` | Admin + CSRF token |
| `POST`, `PUT`, `DELETE` | `/api/stops.php[?id=<stop-id>]` | Admin + CSRF token |
