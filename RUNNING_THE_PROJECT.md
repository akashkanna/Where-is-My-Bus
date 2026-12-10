# Running Where Is My Bus

Follow these steps to run the project locally on Windows.

## Requirements

- Node.js 20 or newer and npm
- PHP 8.1 or newer with the `pdo_mysql` extension
- MySQL 8.0 or compatible MariaDB

The commands below assume the default XAMPP paths:

```powershell
$php = 'C:\xampp\php\php.exe'
$mysql = 'C:\xampp\mysql\bin\mysql.exe'
```

If PHP or MySQL is installed elsewhere, update these paths to match your installation.

## 1. Start MySQL

Start **MySQL** from the XAMPP Control Panel, or start your database service another way. Apache is not required.

Check that Node.js, npm, PHP, and the PHP MySQL extension are available:

```powershell
node --version
npm --version
& $php --version
& $php -m | Select-String '^pdo_mysql$'
```

The last command should print `pdo_mysql`.

## 2. Set up the database (first run only)

Skip this step if the `bus_tracker` database is already set up. From the repository root, connect to MySQL:

```powershell
& $mysql --host=127.0.0.1 --port=3306 --user=root
```

At the MySQL prompt, create the schema and an organization. Replace the example organization name and code with your own:

```sql
source backend/database/schema.sql

INSERT INTO organizations (name, code)
VALUES ('Your Organization Name', 'YOUR-ORG-CODE');

exit
```

If your MySQL account requires a password, add `--password` to the MySQL command.

## 3. Start the PHP API

Open a PowerShell terminal at the repository root. Set the database connection values; the defaults below match a typical local XAMPP installation:

```powershell
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '3306'
$env:DB_NAME = 'bus_tracker'
$env:DB_USER = 'root'
$env:DB_PASS = ''
```

If the database has multiple active organizations, set the code for the one used by public bus searches:

```powershell
$env:PUBLIC_ORGANIZATION_CODE = 'YOUR-ORG-CODE'
```

Start the API server and leave this terminal open:

```powershell
$sessionDir = Join-Path $env:TEMP 'bus-tracker-php-sessions'
New-Item -ItemType Directory -Force -Path $sessionDir | Out-Null
& $php -d "session.save_path=$sessionDir" -S 127.0.0.1:8000 -t backend
```

## 4. Start the frontend

Open a second PowerShell terminal at the repository root:

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

`npm ci` is needed for the initial setup and after changes to `package-lock.json`. Leave this terminal open. Vite prints the local URL; by default it is:

**http://127.0.0.1:5173/**

If that port is in use, Vite may choose another port, such as `5174`.

## 5. Verify the app

Open **http://127.0.0.1:5173/api/stops.php**. A JSON response with a `data` array means the frontend proxy and API are connected. An empty array is normal if no stops have been added yet.

For direct API troubleshooting, open **http://127.0.0.1:8000/api/stops.php**.

## Optional: create or reset an admin

Run this in the backend PowerShell terminal after setting the database variables and creating the organization. Use an active organization code. The password must be at least 12 characters:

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

Sign in at **http://127.0.0.1:5173/admin/login**. Admins can add stops, routes, buses, and driver accounts. Drivers sign in at **http://127.0.0.1:5173/driver/login**.

## Stop the project

Press `Ctrl+C` in both the frontend and backend terminals. Stop MySQL from the XAMPP Control Panel if you started it only for this project.

## Troubleshooting

- **API database connection error:** Confirm MySQL is running and that `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASS` match your database.
- **PHP session permission error:** Start PHP with the `session.save_path` command shown above.
- **Vite `/api` request fails:** Confirm the PHP API is running on port `8000`. Vite forwards `/api` requests to it.
- **No bus search results:** Add stops, a route with its ordered stops, and a bus assigned to that route in the admin console.

For database upgrades, feature details, and the API reference, see [README.md](./README.md).
