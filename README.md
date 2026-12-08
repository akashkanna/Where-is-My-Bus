# Where Is My Bus

A public bus-search application with a separately authenticated admin console. The frontend is React, TypeScript, Vite, and Tailwind CSS. The backend is a PHP 8 REST API using PDO and MySQL.

## Architecture

- Public users do not have accounts. The home page loads stops and searches scheduled routes directly from the API.
- Admins authenticate with an Admin ID and password. PHP stores only a password hash, limits repeated failed attempts, uses an HTTP-only session cookie, rotates the session ID after login, expires sessions after eight hours, and checks a CSRF token for writes.
- Bus, route, stop, and ordered route-stop records are scoped to an active organization. Set `PUBLIC_ORGANIZATION_CODE` when more than one organization is active; a single active organization is selected automatically otherwise.
- Route search returns active buses whose ordered route stops contain the requested start and destination. The response includes intermediate stops and only database-supplied schedule times.
- The previous driver, trip/GPS, alerts, passenger-profile, and organization-settings modules have been removed from the application. No simulation or live-location claim remains.

## Requirements

- Node.js 20+
- PHP 8.1+ with PDO MySQL
- MySQL 8.0+ or compatible MariaDB

## Database setup

Configure the connection variables in the PowerShell terminal that will run PHP:

```powershell
$env:DB_HOST = "127.0.0.1"
$env:DB_PORT = "3306"
$env:DB_NAME = "bus_tracker"
$env:DB_USER = "root"
$env:DB_PASS = ""
```

For a new database, import the simplified schema. It does not insert sample routes, buses, or stops; add only records confirmed for your organization.

```powershell
cmd /c "mysql -u root -p < backend\database\schema.sql"
```

The fresh schema contains no sample transit records. Create your organization's real record before provisioning an admin:

```sql
INSERT INTO organizations (name, code)
VALUES ('<your organization name>', '<your unique organization code>');
```

For an existing database created from the previous schema:

1. Back up the database.
2. Apply the additive migration once. It creates the admin credential and login-throttle tables, copies existing admin password hashes, and adds bus/stop schedule fields. It does not drop existing tables or delete existing data. Existing morning/evening stop times are kept and remain visible as existing schedule data.

```powershell
Get-Content backend\database\migrations\001_simplify_transit.sql -Raw | & "C:\xampp\mysql\bin\mysql.exe" -u root bus_tracker
Get-Content backend\database\migrations\002_unique_stop_names.sql -Raw | & "C:\xampp\mysql\bin\mysql.exe" -u root bus_tracker
```

Run both migrations once, in order, after backing up an existing database. Migration `001` assigns legacy admin accounts IDs in the form `admin-<old-user-id>`; migration `002` enforces unique stop names per organization. Set or replace an admin credential using the setup script below. Legacy user, driver, trip, alert, and settings tables remain in an upgraded database for data preservation, but the application no longer uses their APIs.

## Create or reset an admin credential

Set these variables in the PHP process environment after importing the schema and creating an active organization. Admin IDs may include an email address. The password must be at least 12 characters. The setup script hashes it with PHP `password_hash`; it is never sent to or embedded in the frontend.

```powershell
$env:ADMIN_ORGANIZATION_CODE = "TCE-2026"
$env:ADMIN_ID = "transit-admin"
$env:ADMIN_PASSWORD = "<choose-a-unique-strong-password>"
php backend\scripts\create-admin.php
Remove-Item Env:ADMIN_ORGANIZATION_CODE, Env:ADMIN_ID, Env:ADMIN_PASSWORD
```

For multiple active organizations, configure the public search tenant when starting PHP:

```powershell
$env:PUBLIC_ORGANIZATION_CODE = "TCE-2026"
```

Start the backend from the repository root:

```powershell
php -S 127.0.0.1:8000 -t backend
```

## Run the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173/>. Vite proxies `/api` to the PHP server. The UI displays API errors instead of substituting fake data when the backend is unavailable.

## API

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/stops.php` | Public stop list |
| `GET` | `/api/search.php?from=<stop-id>&to=<stop-id>` | Public route search |
| `GET` | `/api/routes.php[?id=<route-id>]` | Public routes and route details |
| `GET` | `/api/buses.php[?id=<bus-id>]` | Public bus information |
| `POST` | `/api/auth.php?action=login` | Admin ID/password |
| `GET` | `/api/auth.php?action=me` | Authenticated admin session |
| `POST` | `/api/auth.php?action=logout` | Authenticated admin session + CSRF token |
| `POST`, `PUT`, `DELETE` | `/api/buses.php[?id=<bus-id>]` | Admin + CSRF token |
| `POST`, `PUT`, `DELETE` | `/api/routes.php[?id=<route-id>]` | Admin + CSRF token |
| `POST`, `PUT`, `DELETE` | `/api/stops.php[?id=<stop-id>]` | Admin + CSRF token |

Admin write APIs validate inputs and organization ownership server-side. Stops assigned to routes and routes assigned to buses cannot be deleted until unassigned.

## Removed functionality

- User, driver, and OTP sign-in/registration screens and APIs.
- Live tracker pages, driver GPS reporting, trip controls, and simulated/live-location UI.
- Alerts, passenger profiles, user management, organization settings, and fleet map screens.

Fresh installs now contain organizations, admins, admin login-attempt limits, buses, routes, stops, and route-stop mappings. The migration deliberately retains legacy tables in existing databases to avoid deleting data; remove them separately only after reviewing and backing up that data.
