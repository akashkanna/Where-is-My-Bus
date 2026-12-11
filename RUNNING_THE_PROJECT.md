# Running Where Is My Bus

Use PowerShell from the repository root (the folder containing `package.json`).

## Project Folders

| Folder / File | Contents | How to run / use |
| --- | --- | --- |
| `backend/` | PHP 8 REST API, `schema.sql` & migrations in `backend/database/`, and `backend/scripts/create-admin.php` | Start MySQL, then run PHP on port `8000` |
| `user-driver/` | Passenger route search, Morning/Evening route details, live tracking, "Inside bus" control, Driver dashboard, and `user-driver/android/` Capacitor project | `npm run dev` (or `npm run dev:user-driver`) |
| `admin/` | Admin portal for managing buses, routes, stops, and driver accounts | `npm run dev:admin` |
| `scripts/` | Android APK build script (`build-apk.mjs`) | `npm run build:apk` |

Both frontend apps share one dependency install at the repository root.

## 1. Configure `.env` and Prepare MySQL

Install Node.js 20+, PHP 8.1+ with `pdo_mysql`, and MySQL 8.0+ (or MariaDB).

1. Copy the template if `.env` does not exist yet:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Start **MySQL** in the XAMPP Control Panel (or your database service).
3. For a fresh database, open MySQL from the repository root (add `--password` if your root account has a password):
   ```powershell
   $mysql = 'C:\xampp\mysql\bin\mysql.exe'
   & $mysql --host=127.0.0.1 --port=3306 --user=root
   ```
4. Import the schema and create an organization:
   ```sql
   source backend/database/schema.sql

   INSERT INTO organizations (name, code)
   VALUES ('Your Organization Name', 'YOUR-ORG-CODE');

   exit
   ```
   If you already have a `bus_tracker` database from an older version, see [Upgrade a Legacy Database](./README.md#upgrade-a-legacy-database).

## 2. Start the PHP API Backend

In PowerShell at the repository root, configure the database environment variables (PHP reads them via `getenv()`):

```powershell
$php = 'C:\xampp\php\php.exe'
& $php -m | Select-String '^pdo_mysql$'

$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '3306'
$env:DB_NAME = 'bus_tracker'
$env:DB_USER = 'root'
$env:DB_PASS = ''
```

If multiple organizations are active in the database, also set `$env:PUBLIC_ORGANIZATION_CODE = 'YOUR-ORG-CODE'`.

### Create an Admin Account (First Setup)

```powershell
$env:ADMIN_ORGANIZATION_CODE = 'YOUR-ORG-CODE'
$env:ADMIN_ID = 'transit-admin'
$credential = Get-Credential -UserName $env:ADMIN_ID -Message 'Enter the app admin password (12+ chars)'
$env:ADMIN_PASSWORD = $credential.GetNetworkCredential().Password
try {
    & $php .\backend\scripts\create-admin.php
} finally {
    Remove-Item Env:ADMIN_ORGANIZATION_CODE, Env:ADMIN_ID, Env:ADMIN_PASSWORD
    Remove-Variable credential
}
```

### Run the PHP Server on `0.0.0.0:8000`

Binding to `0.0.0.0:8000` allows both local browser development and physical Android phones on the same Wi-Fi network to reach the API:

```powershell
$php = 'C:\xampp\php\php.exe'
$sessionDir = Join-Path $env:TEMP 'bus-tracker-php-sessions'
New-Item -ItemType Directory -Force -Path $sessionDir | Out-Null
& $php -d "session.save_path=$sessionDir" -S 0.0.0.0:8000 -t backend
```

Leave this terminal open.

## 3. Start the Frontend Apps (Web Development)

Ensure `VITE_API_BASE_URL` is commented out or unset in `.env` so Vite proxies `/api` to `http://127.0.0.1:8000`.

### User & Driver App (Terminal 2)

```powershell
npm ci
npm run dev
```

(`npm run dev:user` and `npm run dev:user-driver` run the same server.)

- **Passenger home:** `http://127.0.0.1:5173/`
- **Driver sign-in:** `http://127.0.0.1:5173/driver/login`
- **Phone browser on the same Wi-Fi:** `http://<YOUR_PC_LAN_IP>:5173/` (allow port `5173` through Windows Firewall if prompted).

### Admin Portal (Terminal 3)

```powershell
npm run dev:admin
```

- **Admin sign-in:** `http://127.0.0.1:5174/admin/login`
- Under **Drivers**, create driver accounts (Driver ID, name, phone number, 12+ char password) so drivers can sign in and start live trips.

## 4. Build & Install the Android APK (Capacitor)

The Capacitor Android app (`com.whereismybus.app`) is configured in `capacitor.config.ts` with `webDir: 'user-driver/dist'`, `server.cleartext: true`, and `CapacitorHttp` enabled.

### Step 1: Set `VITE_API_BASE_URL` in `.env`

Choose the target backend URL in root `.env`:

- **Android Emulator:** Leave `VITE_API_BASE_URL` commented/unset (falls back to `http://10.0.2.2:8000` automatically) or set:
  ```env
  VITE_API_BASE_URL=http://10.0.2.2:8000
  ```
- **Physical Android phone over Wi-Fi / LAN:** Run `ipconfig` to find your PC's IPv4 address, make sure PHP is running via `0.0.0.0:8000` (with port `8000` allowed in Windows Firewall), and set:
  ```env
  VITE_API_BASE_URL=http://<YOUR_PC_LAN_IP>:8000
  ```
- **Production live server:**
  ```env
  VITE_API_BASE_URL=https://<YOUR_LIVE_API_DOMAIN>
  ```

### Step 2: Rebuild the Debug APK

Run from the repository root whenever `VITE_API_BASE_URL` or `user-driver/` source code changes:

```powershell
npm run build:apk
```

This runs `npm run build:user`, syncs `user-driver/dist` via `npx cap sync android`, configures JDK 21 (`%LOCALAPPDATA%\WhereIsMyBus\jdk21`) and Android SDK 35 (`%LOCALAPPDATA%\Android\Sdk`), and executes `gradlew.bat -p user-driver/android assembleDebug`.

The generated APK is saved at:

```text
user-driver/android/app/build/outputs/apk/debug/app-debug.apk
```

### Step 3: Install and Test on an Android Phone

- **Install via USB (`adb`):**
  ```powershell
  & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r user-driver/android/app/build/outputs/apk/debug/app-debug.apk
  ```
- **Or install manually:** Copy `user-driver/android/app/build/outputs/apk/debug/app-debug.apk` to your phone and open it to install.
- **Grant Location permissions:** Open the app and grant **Location** access when prompted (required for Driver live GPS tracking and Passenger **"Inside bus"** verification). If denied earlier, enable it under **Settings → Apps → Where is my bus → Permissions → Location**.

*(Optional USB-only shortcut: if testing over USB with `VITE_API_BASE_URL=http://127.0.0.1:8000`, run `adb reverse tcp:8000 tcp:8000`.)*

## 5. Production Web Builds & Verification

```powershell
npm run typecheck
npm run build
```

- `user-driver/dist/` contains the Passenger/Driver build.
- `admin/dist/` contains the Admin portal build.
- For separate-origin deployments, set `VITE_API_BASE_URL`, `VITE_USER_URL`, and `VITE_ADMIN_URL` in `.env` before running `npm run build`, and serve each `dist/` directory with SPA HTML fallback.

## Troubleshooting

- **API unreachable from phone over LAN:** Confirm PHP was started with `-S 0.0.0.0:8000` (not `127.0.0.1:8000`), verify both devices are on the same Wi-Fi network, and allow TCP port `8000` in Windows Defender Firewall.
- **`/api/stops.php` returns 503 or DB error:** Check that MySQL is running, `DB_*` env vars are set in the PHP terminal, `schema.sql` was imported, and one active organization exists (or `PUBLIC_ORGANIZATION_CODE` is set).
- **`EPERM` on `esbuild.exe` during `npm ci`:** Stop running Vite dev servers (`Ctrl+C`), then rerun `npm ci`.
