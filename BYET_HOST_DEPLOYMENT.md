# Byet.host Deployment Guide

This guide deploys the **Where Is My Bus** React + PHP + MySQL/MariaDB application to a Byet.host free hosting account for development/demo use.

## 1. Prepare the project locally

From the project root:

```powershell
npm ci
npm run typecheck
npm run build
```

The build creates:

```text
user-driver/dist/   # user/driver web app
admin/dist/         # admin web app
backend/            # PHP API
```

Do not upload `node_modules`, `.git`, `.env`, Android files, or local development files.

## 2. Create the Byet.host account

1. Open [Byet.host](https://byet.host/free-hosting/).
2. Create a free hosting account and choose a free subdomain.
3. Open the hosting control panel.
4. Note the following values from the panel:
   - MySQL hostname
   - Database name
   - Database username
   - Database password
   - FTP hostname, username, and password

The database hostname may not be `127.0.0.1`; use the exact hostname shown by Byet.host.

## 3. Create the database

1. Open **MySQL Databases** in the Byet.host control panel.
2. Create a database and database user if the panel requires separate creation.
3. Open **phpMyAdmin**.
4. Select the new database.
5. Import:

```text
backend/database/schema.sql
```

6. Import the migration files in order if the schema does not already include them:

```text
backend/database/migrations/001_simplify_transit.sql
backend/database/migrations/002_unique_stop_names.sql
backend/database/migrations/003_driver_accounts.sql
backend/database/migrations/004_live_bus_trips.sql
backend/database/migrations/005_driver_profiles.sql
```

## 4. Upload the PHP backend

Upload the **contents** of `backend/` into a directory named `api` inside `public_html`:

```text
public_html/
└── api/
    ├── .htaccess
    ├── index.php
    ├── api/
    ├── config/
    ├── controllers/
    ├── middleware/
    ├── models/
    └── database/       # optional; do not expose this publicly if possible
```

If the hosting panel supports PHP environment variables, configure these values there:

```text
DB_HOST=<Byet.host MySQL hostname>
DB_PORT=3306
DB_NAME=<Byet.host database name>
DB_USER=<Byet.host database username>
DB_PASS=<Byet.host database password>
FRONTEND_ORIGIN=https://<your-subdomain>
```

Do not upload `.env` or commit production database credentials to Git.

If Byet.host does not provide environment-variable configuration, update the database connection method in `backend/config/database.php` using the hosting credentials, then keep that edited file outside Git. Prefer the hosting panel's environment-variable feature when available.

## 5. Upload the frontend

Choose one of these layouts.

### Option A: One demo site

Upload the contents of `user-driver/dist/` into `public_html/` and the PHP backend into `public_html/api/`:

```text
public_html/
├── index.html
├── assets/
└── api/
```

This gives the user/driver portal at:

```text
https://<your-subdomain>/
```

### Option B: User and admin portals

Use separate hosting subdomains or directories:

```text
user.<your-domain>/   -> user-driver/dist/
admin.<your-domain>/  -> admin/dist/
api.<your-domain>/    -> backend/
```

For the simplest demo, use Option A first. The admin portal can be uploaded to a second subdomain after the user portal works.

## 6. Configure the production API URL

The web frontend already uses relative `/api` requests in production. Therefore, when the frontend and API are under the same domain, no `VITE_API_BASE_URL` value is required.

If the API is hosted on a separate subdomain, create a root `.env` file before building:

```text
VITE_API_BASE_URL=https://api.<your-domain>
```

Then rebuild:

```powershell
npm run build:user
npm run build:admin
```

Upload the newly generated `dist` folders again.

## 7. Create the first admin account

The local CLI script may not be usable on shared hosting. First check whether Byet.host provides SSH or a PHP command-line terminal.

If it does not, create the first admin using phpMyAdmin only if the project has a documented password-hashing flow. Do not insert a plain-text password into the database. The safest approach is to run the existing script locally against the hosted database only if remote database access is enabled:

```powershell
$env:DB_HOST = '<Byet.host MySQL hostname>'
$env:DB_NAME = '<database name>'
$env:DB_USER = '<database username>'
$env:DB_PASS = '<database password>'
$env:ADMIN_ORGANIZATION_CODE = '<organization code>'
$env:ADMIN_ID = 'transit-admin'
$env:ADMIN_PASSWORD = '<12+ character password>'
php backend/scripts/create-admin.php
```

Remove these environment variables after the command completes.

## 8. Test the deployment

Open these URLs in a browser:

```text
https://<your-subdomain>/
https://<your-subdomain>/api/index.php
https://<your-subdomain>/api/auth.php?action=me
```

Then verify:

1. The frontend loads without a blank page.
2. Browser DevTools shows API requests going to `/api/...`.
3. Login works.
4. Admin can create a stop, bus, route, and driver.
5. Driver login works.
6. Live-trip requests do not return PHP, database, CORS, or session errors.

## 9. Common Byet.host issues

- **Database connection failed:** use the exact Byet.host database hostname and prefixed database/user names.
- **404 for `/api/...`:** confirm the backend contents are inside `public_html/api/` and that `.htaccess` was uploaded.
- **CORS or login-session errors:** set `FRONTEND_ORIGIN` to the exact HTTPS frontend URL and ensure cookies are not blocked.
- **Blank React page after refresh:** configure SPA fallback/rewrite support in the frontend `.htaccess`.
- **PHP version error:** select PHP 8.x in the hosting control panel.
- **Live tracking stops:** free shared hosting may restrict long-running background processes; this demo should use normal request-based GPS updates.

## 10. Recommended demo deployment order

1. Deploy the database.
2. Deploy `backend` to `/api`.
3. Test `/api/index.php`.
4. Deploy `user-driver/dist` to `public_html`.
5. Test login and public bus search.
6. Deploy `admin/dist` to a separate subdomain or directory.
7. Create demo data and test a complete driver trip.

