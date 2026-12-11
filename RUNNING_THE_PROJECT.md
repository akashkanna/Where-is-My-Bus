# Running Where Is My Bus

Use PowerShell from the repository root, the folder containing `package.json`.

## Project folders

| Folder | Contents | How to run locally |
| --- | --- | --- |
| `backend/` | PHP API, database schema and migrations in `backend/database/`, and admin setup script | Start MySQL, then run the PHP command below |
| `user-driver/` | Passenger search and bus tracking, plus Driver sign-in and dashboard | `npm run dev:user-driver` from the repository root |
| `admin/` | Admin sign-in and management of buses, routes, stops, and drivers | `npm run dev:admin` from the repository root |

Both frontend apps share one dependency install at the repository root.

## 1. Start MySQL and prepare the database

Install Node.js 20 or newer with npm, PHP 8.1 or newer with `pdo_mysql`, and MySQL 8.0 or compatible MariaDB. Start **MySQL** in the XAMPP Control Panel or start your existing database service.

For a fresh database, open the MySQL client from the repository root. The examples use the default XAMPP paths. Adjust the executable paths and connection settings for your installation. Add `--password` if your MySQL account requires a password.

```powershell
$mysql = 'C:\xampp\mysql\bin\mysql.exe'
& $mysql --host=127.0.0.1 --port=3306 --user=root
```

At the MySQL prompt, import the schema and create an organization with your own name and code.

```sql
source backend/database/schema.sql

INSERT INTO organizations (name, code)
VALUES ('Your Organization Name', 'YOUR-ORG-CODE');

exit
```

If you already have an up-to-date `bus_tracker` database, use it directly. See the [database upgrade steps](./README.md#upgrade-a-legacy-database) for an older schema.

## 2. Start the PHP API

In PowerShell at the repository root, set the PHP executable and database connection details. The example `DB_PASS` is blank for a passwordless local MySQL account.

```powershell
$php = 'C:\xampp\php\php.exe'
& $php -m | Select-String '^pdo_mysql$'

$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '3306'
$env:DB_NAME = 'bus_tracker'
$env:DB_USER = 'root'
$env:DB_PASS = ''
```

If there are multiple active organizations, set `$env:PUBLIC_ORGANIZATION_CODE` to the code for public bus searches.

### Create an admin on first setup

If you need to create or reset an admin, run this before starting PHP in the same PowerShell window. Use an active organization code and a password of at least 12 characters.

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

### Run the API on port 8000

```powershell
$php = 'C:\xampp\php\php.exe'
$sessionDir = Join-Path $env:TEMP 'bus-tracker-php-sessions'
New-Item -ItemType Directory -Force -Path $sessionDir | Out-Null
& $php -d "session.save_path=$sessionDir" -S 127.0.0.1:8000 -t backend
```

Leave this terminal open.

## 3. Start User and Driver

Open a second PowerShell terminal at the repository root. Run `npm ci` on first setup and after changes to `package-lock.json`.

```powershell
npm ci
npm run dev:user-driver
```

`npm run dev:user` also starts the same app.

- [Passenger home](http://127.0.0.1:5173/)
- [Driver sign-in](http://127.0.0.1:5173/driver/login)

## 4. Start Admin

Open a third PowerShell terminal at the repository root. The dependency install from step 3 is shared.

```powershell
npm run dev:admin
```

Open [Admin sign-in](http://127.0.0.1:5174/admin/login). In **Drivers**, create an account with a unique Driver ID, driver name, phone number, and a password of at least 12 characters. Drivers can then sign in and choose a bus in their dashboard.

## Verify and stop

- Open the [User/Driver API](http://127.0.0.1:5173/api/stops.php) and the [Admin API](http://127.0.0.1:5174/api/stops.php). Both should return JSON with a `data` array. For a new organization, add stops, an ordered route, and a bus assigned to that route to populate public search.
- If a proxy request fails, check the [PHP API directly](http://127.0.0.1:8000/api/stops.php). For a database error, check that MySQL is running and verify the API terminal's `DB_*` values.
- If npm reports `ENOENT` for `package.json`, return to the repository root before running npm commands.
- If `npm ci` reports `EPERM` for `esbuild.exe` on Windows, stop both Vite servers with `Ctrl+C`, then rerun `npm ci` from the repository root. Start Vite after the install succeeds. An interrupted install can leave the `vite` command unavailable.
- If port `5173` or `5174` is busy, stop the old server using it before starting the corresponding app. Use the listed `127.0.0.1` URLs consistently for PHP sessions across the two ports.
- To stop the project, press `Ctrl+C` in each app terminal and the PHP terminal. Stop MySQL if you started it for this project.

## Build both frontends

### Android User/Driver debug APK

Start the PHP API on port 8000. Connect an Android device with USB debugging enabled or start an Android Studio emulator. From PowerShell at the repository root, forward the device's API port to the PC.

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:8000 tcp:8000
```

To rebuild the APK after editing the app, use Android SDK 35 and JDK 21. This machine's project JDK is under `%LOCALAPPDATA%\WhereIsMyBus\jdk21`. Select that JDK in Android Studio's Gradle settings when opening this project.

```powershell
npm run build:user
npx cap sync android
$env:JAVA_HOME = (Get-ChildItem "$env:LOCALAPPDATA\WhereIsMyBus\jdk21" -Directory | Select-Object -First 1).FullName
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
.\user-driver\android\gradlew.bat -p user-driver/android assembleDebug
```

Open `user-driver/android` in Android Studio to run on a device. The APK is at `user-driver/android/app/build/outputs/apk/debug/app-debug.apk`. For a standalone deployment, set `VITE_API_BASE_URL` to the hosted HTTPS PHP origin before building and syncing.

### Web builds

From the repository root:

```powershell
npm run typecheck
npm run build
```

The User/Driver output is in `user-driver/dist/`. The Admin output is in `admin/dist/`. To build one app, use `npm run build:user` or `npm run build:admin`.

For deployment on separate origins, set `VITE_ADMIN_URL` and `VITE_USER_URL` to the respective full origins at build time. Serve each output with an HTML fallback for its client-side routes and forward `/api` on each origin to the PHP backend.
