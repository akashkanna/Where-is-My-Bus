# CampusTransit — Live Campus & Fleet Bus Tracker

React, Vite, Tailwind CSS frontend with a PHP 8+ REST API using PDO and MySQL. The frontend keeps the reference prototype usable with mock fleet data when the PHP server cannot be reached.

## Requirements

- Node.js 20+
- PHP 8.1+ with PDO MySQL
- MySQL 8.0+ (or compatible MariaDB)

## Database setup (PowerShell)

From the repository root, import the schema:

```powershell
cmd /c "mysql -u root -p < backend\database\schema.sql"
```

Set database connection values in the PowerShell window that will run PHP (adjust credentials as necessary):

```powershell
$env:DB_HOST = "127.0.0.1"
$env:DB_PORT = "3306"
$env:DB_NAME = "bus_tracker"
$env:DB_USER = "root"
$env:DB_PASS = ""
```

Create an active organization, users, routes, buses, and trips before signing in to the PHP-backed app. The API only returns data from the authenticated user's organization.

Account roles are `ADMIN`, `USER`, and `DRIVER`. The frontend panels are available at `/admin`, `/user/home`, and `/driver/dashboard`; assign each driver to a bus and scheduled trip to enable trip control.

## Run the PHP backend

In a PowerShell terminal from the repository root:

```powershell
php -S 127.0.0.1:8000 -t backend
```

Health check: <http://127.0.0.1:8000/>.

For local OTP testing only, set the same six-digit value as the frontend demo OTP before starting PHP:

```powershell
$env:AUTH_OTP_CODE = "482916"
php -S 127.0.0.1:8000 -t backend
```

This setting is a shared local test code, not an OTP delivery service. Do not use it in production. Production login requires a real SMS/OTP provider, rate limiting, HTTPS, and appropriately configured secure PHP sessions.

## Run the React frontend

In a second PowerShell terminal from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173/>. Vite proxies `/api` requests to `http://127.0.0.1:8000`; the PHP CORS default allows the Vite origin. If PHP/MySQL is not available, requests that cannot reach the API use the included demo data so the UI remains interactive.

## API endpoints

- `POST /api/auth.php?action=login` — organization code, mobile number, OTP (or existing password-based login)
- `GET|POST|PUT /api/buses.php` — fleet data and bus/driver updates
- `GET|POST|PUT /api/routes.php` — routes and ordered stops
- `GET /api/trips.php?action=assigned&shift=MORNING|EVENING` — assigned driver's daily trips
- `GET|POST /api/trips.php` — active trip data; drivers start/end trips with `action=start|end` and send GPS updates with `action=location`
- `GET|POST /api/alerts.php` — User alerts, driver broadcasts, and admin announcements
- `GET|POST /api/users.php` — User profiles and bus assignments
- `GET|PUT /api/settings.php` — organization settings

The schema is for a fresh database. Configure a non-wildcard frontend origin, a real OTP provider, secure session settings, and production-grade operational controls before deployment.
