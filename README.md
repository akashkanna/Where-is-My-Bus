# Where Is My Bus

A public bus-search application with separate admin and driver sign-in screens. The frontend is React, TypeScript, Vite, and Tailwind CSS. The backend is a PHP 8 REST API using PDO and MySQL.

## Architecture

- Public users do not have accounts. The home page loads stops and searches scheduled routes directly from the API.
- Admins and drivers authenticate with their respective IDs and passwords. PHP stores password hashes, limits repeated failed attempts, rotates the HTTP-only session on login, expires sessions after eight hours, and checks a CSRF token for authenticated writes.
- Admins manage driver profiles. Drivers choose an available bus from their organization, start and end trips, share bus GPS during a trip, mark stops passed, and send passenger alerts.
- Bus, route, stop, and ordered route-stop records are scoped to an active organization. Set `PUBLIC_ORGANIZATION_CODE` when more than one organization is active; a single active organization is selected automatically otherwise.
- Route search returns active buses whose ordered route stops contain the requested start and destination. The response includes intermediate stops and only database-supplied schedule times.
- Public search displays scheduled service information and identifies buses with an active trip. The bus details page shows the latest GPS update, next stop, and driver alert during a trip.

## Run locally on Windows

Use PowerShell from the repository root, the folder containing `frontend` and `backend`. You need Node.js 20 or newer with npm, PHP 8.1 or newer with `pdo_mysql`, and MySQL 8.0 or compatible MariaDB. These commands use the default XAMPP installation path. If you installed PHP and MySQL separately, use the paths to your `php` and `mysql` executables.

### 1. Start MySQL and check the tools

Start **MySQL** from the XAMPP Control Panel or start your existing database service. The PHP development server serves the API on port `8000`, so XAMPP Apache is optional.

```powershell
$php = 'C:\xampp\php\php.exe'
$mysql = 'C:\xampp\mysql\bin\mysql.exe'
node --version
npm --version
& $php --version
& $php -m | Select-String '^pdo_mysql$'
```

The last command should print `pdo_mysql`. If the database uses a different port or user, use those values in the MySQL client and in the PHP settings in step 3. Add `--password` to the MySQL client command if your account requires a password.

### 2. Prepare the database

If `bus_tracker` already has the current schema, proceed to step 3 with that database. For a new database, open the MySQL client from the repository root.

```powershell
& $mysql --host=127.0.0.1 --port=3306 --user=root
```

At the MySQL prompt, run the commands below. Replace the organization name and code with your own values before running the `INSERT`.

```sql
source backend/database/schema.sql

INSERT INTO organizations (name, code)
VALUES ('Your Organization Name', 'YOUR-ORG-CODE');

exit
```

The fresh schema starts with empty stops, routes, and buses. To make public searches return results, create an admin in step 3, then add stops, a route with its ordered stops, and a bus assigned to that route in the admin console.

#### Upgrade a legacy database

Back up `bus_tracker` before upgrading. From the same MySQL client, run each pending migration in order and check that it succeeds before continuing. If your database already has live trip support, start with `005`.

```sql
source backend/database/migrations/001_simplify_transit.sql
source backend/database/migrations/002_unique_stop_names.sql
source backend/database/migrations/003_driver_accounts.sql
source backend/database/migrations/004_live_bus_trips.sql
source backend/database/migrations/005_driver_profiles.sql
```

Migration `001` copies legacy admin password hashes into accounts named `admin-<old-user-id>` and preserves existing morning and evening stop times. Migration `002` requires stop names to be unique within each organization. If it reports duplicates, resolve those names in the existing data before retrying `002`.

Migration `003` creates the driver accounts table. Migration `005` adds driver name and phone number. Existing accounts keep their Driver ID and password. Use **Admin → Drivers → Edit** to enter the new details for existing accounts.

Migration `004` adds the current live trip for each bus. Starting a trip requires a bus with an active route, at least two stops, and device location permission. Drivers select the bus in their dashboard. Use an HTTPS URL for GPS on a phone. The localhost development URL supports browser geolocation. Ending a trip or signing out stops GPS sharing. Passenger alerts appear in the app.

### 3. Configure and start the PHP backend

In the same PowerShell window, set the database connection values. An empty `DB_PASS` matches a local XAMPP account with a blank password. For a password-protected account, set `DB_PASS` to that account's password in this window.

```powershell
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '3306'
$env:DB_NAME = 'bus_tracker'
$env:DB_USER = 'root'
$env:DB_PASS = ''
```

If the database contains multiple active organizations, choose the organization used for public bus searches. Replace the example with its actual code.

```powershell
$env:PUBLIC_ORGANIZATION_CODE = 'YOUR-ORG-CODE'
```

#### Optional admin setup

Run this in the same PowerShell window if you need to create or reset an admin. Use an active organization code and a password of at least 12 characters. The script stores a password hash.

```powershell
$env:ADMIN_ORGANIZATION_CODE = 'YOUR-ORG-CODE'
$env:ADMIN_ID = 'transit-admin'
$credential = Get-Credential -UserName $env:ADMIN_ID -Message 'Enter the app admin password'
$env:ADMIN_PASSWORD = $credential.GetNetworkCredential().Password
try {
    & $php .\backend\scripts\create-admin.php
} finally {
    Remove-Item Env:ADMIN_ORGANIZATION_CODE, Env:ADMIN_ID, Env:ADMIN_PASSWORD
    Remove-Variable credential
}
```

Start PHP from the repository root and leave this terminal open. Store PHP sessions in your Windows temporary directory so PHP can write them even if the XAMPP session directory is restricted.

```powershell
$sessionDir = Join-Path $env:TEMP 'bus-tracker-php-sessions'
New-Item -ItemType Directory -Force -Path $sessionDir | Out-Null
& $php -d "session.save_path=$sessionDir" -S 127.0.0.1:8000 -t backend
```

### 4. Install and start the frontend

Open a second PowerShell window at the repository root. Run `npm ci` on the first setup and after changes to `package-lock.json`.

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Leave this terminal open and open the **Local** URL printed by Vite. The default is [127.0.0.1:5173](http://127.0.0.1:5173/). If that port is busy, Vite can use the next available port, such as `5174`. Append `/admin/login` to the same URL to sign in as an admin.

Open **Drivers** in the admin console to create an account with a unique Driver ID, driver name, phone number, and a password of at least 12 characters. Drivers sign in using `/driver/login` and choose a bus at `/driver`.

### 5. Verify the app

Open `/api/stops.php` on the Vite URL, for example [127.0.0.1:5173/api/stops.php](http://127.0.0.1:5173/api/stops.php). It should return JSON with a `data` array. An empty array is expected for an organization with no stops. Once stops, a route, and an assigned bus are available, select a start and destination on the homepage and run a search.

- If the Vite API URL fails, check the [PHP endpoint on port 8000](http://127.0.0.1:8000/api/stops.php). Vite forwards `/api` to that port.
- If PHP reports a database connection error, check that MySQL is running and that the PHP terminal has the correct `DB_*` values. If PHP reports a session permission error, restart it with the `session.save_path` command from step 3.
- To stop the app, press `Ctrl+C` in the frontend and backend terminals.

## API

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/stops.php` | Public stop list |
| `GET` | `/api/search.php?from=<stop-id>&to=<stop-id>` | Public route search |
| `GET` | `/api/routes.php[?id=<route-id>]` | Public routes and route details |
| `GET` | `/api/buses.php[?id=<bus-id> or ?number=<bus-number>]` | Public bus information |
| `POST` | `/api/auth.php?action=login` | Admin ID/password |
| `POST` | `/api/auth.php?action=driver-login` | Driver ID/password |
| `GET` | `/api/auth.php?action=me` | Current session |
| `POST` | `/api/auth.php?action=logout` | Admin or driver session + CSRF token |
| `GET`, `POST`, `PUT`, `DELETE` | `/api/drivers.php[?id=<driver-account-id>]` | Admin driver management. Writes require CSRF. |
| `GET` | `/api/live-trips.php` | Public active trip status and latest GPS and alert |
| `GET` | `/api/live-trips.php?action=mine[&bus_id=<bus-id>]` | Available buses, selected bus route, and current trip |
| `POST` | `/api/live-trips.php?action=start\|location\|progress\|alert\|end` | Driver trip controls + CSRF token |
| `POST`, `PUT`, `DELETE` | `/api/buses.php[?id=<bus-id>]` | Admin + CSRF token |
| `POST`, `PUT`, `DELETE` | `/api/routes.php[?id=<route-id>]` | Admin + CSRF token |
| `POST`, `PUT`, `DELETE` | `/api/stops.php[?id=<stop-id>]` | Admin + CSRF token |

Admin write APIs validate inputs and organization ownership server-side. Stops assigned to routes and routes assigned to buses cannot be deleted until unassigned.

## Removed functionality

- Passenger and OTP sign-in/registration screens and APIs.
- Alerts, passenger profiles, user management, organization settings, and fleet map screens.

Fresh installs contain organizations, admins, drivers, login-attempt limits, buses, routes, stops, route-stop mappings, and current live trips. Upgrades preserve the legacy tables in existing databases.
