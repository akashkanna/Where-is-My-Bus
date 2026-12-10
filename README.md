# Where Is My Bus

A bus-search application with a User/Driver frontend and a separate Admin frontend. Both use React, TypeScript, Vite, and Tailwind CSS. The backend is a PHP 8 REST API using PDO and MySQL.

## Architecture

- Public users do not have accounts. The home page loads stops and searches scheduled routes directly from the API.
- Admins and drivers authenticate with their respective IDs and passwords. PHP stores password hashes, limits repeated failed attempts, rotates the HTTP-only session on login, expires sessions after eight hours, and checks a CSRF token for authenticated writes.
- Admins manage driver profiles. Drivers choose an available bus from their organization, start and end trips, share bus GPS during a trip, mark stops passed, and send passenger alerts.
- Bus, route, stop, and ordered route-stop records are scoped to an active organization. Set `PUBLIC_ORGANIZATION_CODE` when more than one organization is active; a single active organization is selected automatically otherwise.
- Route search returns active buses whose ordered route stops contain the requested start and destination. The response includes intermediate stops and only database-supplied schedule times.
- Public search displays scheduled service information and identifies buses with an active trip. The bus details page shows the latest GPS update, next stop, and driver alert during a trip.

## Run locally on Windows

See [RUNNING_THE_PROJECT.md](./RUNNING_THE_PROJECT.md) for the folder layout, database setup, and separate start commands for the User/Driver and Admin apps.

## Upgrade a legacy database

Back up `bus_tracker` before upgrading. From a MySQL client opened at the repository root, run each pending migration in order and check that it succeeds before continuing. If your database already has live trip support, start with `005`.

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
