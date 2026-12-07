# Bus Tracker Web

Decoupled, HTML/CSS-only passenger and admin web panels with a modular PHP 8+ REST API and MySQL schema. The frontend is static and can be replaced independently.

## Requirements

- PHP 8.0+ with PDO MySQL enabled
- MySQL 8.0+ (or a compatible MariaDB release)
- A web server, or PHP's built-in development server

## Setup (Windows / XAMPP / Laragon)

Run the following from the `bus-tracker-web` directory. Import the schema from Command Prompt (or invoke the same command with `cmd.exe /c` in PowerShell):

```bat
mysql -u root -p < backend\database\schema.sql
```

The schema creates and selects the `bus_tracker` database. If `mysql` is not on `PATH`, use its full path, for example `C:\xampp\mysql\bin\mysql.exe`.

Set connection variables in the server environment if your local MySQL settings differ from the defaults:

```text
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=bus_tracker
DB_USER=root
DB_PASS=
```

Open a terminal in this directory and start the API:

```powershell
php -S 127.0.0.1:8000 -t backend
```

Health check: <http://127.0.0.1:8000/>. API endpoints are under `/api/`, for example `/api/routes.php`.

In a second terminal, serve the static frontend:

```powershell
php -S 127.0.0.1:8080 -t frontend
```

Open <http://127.0.0.1:8080/>. Serving it over HTTP (instead of opening the file directly) gives the API a stable allowed CORS origin.

Alternatively, import `backend\database\schema.sql` using phpMyAdmin or the XAMPP/Laragon database UI.

## API notes

The endpoints are starter scaffolding, not a production deployment. Configure an explicit CORS origin, TLS, secure session settings, authentication rate limiting, and operational error logging before deployment. Login uses PHP sessions; the role middleware provides the initial role guard. Seed organization, user, route, and bus records before using protected endpoints. GPS ingestion and ETA/geofence services are scaffolds to extend with your trip policies.

The frontend is static HTML/CSS and uses illustrative sample data; form submissions are not wired to API calls yet.
