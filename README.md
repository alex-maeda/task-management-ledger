# Ledger - task management

A small task manager, built as a take-home exercise.

- `ledger-api/` - ASP.NET Core 8 + EF Core + SQLite
- `ledger-frontend/` - React 19 + TypeScript + Vite + TanStack Query

## Running it

Prerequisites: [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0), Node 20.19+ or 22+.

**1. Backend** (http://localhost:5171, Swagger UI at `/swagger`):

```bash
cd ledger-api/TaskManager.Api
dotnet run --launch-profile http
```

The SQLite file (`app.db`) is created on first run and EF Core migrations are applied at startup, so there is no manual database setup.

**2. Frontend** (http://localhost:5173), in a second terminal:

```bash
cd ledger-frontend
npm install
npm run dev
```

Open http://localhost:5173 and register an account. Vite proxies `/api` to the backend, so the browser only ever talks to one origin.

**Tests:**

```bash
cd ledger-api
dotnet test
```

### If `dotnet run` is blocked by an Application Control policy

On Windows with Smart App Control or WDAC enabled, `dotnet run` fails with `Win32Exception (4551): An Application Control policy has blocked this file`. The build succeeds; what is blocked is the unsigned `TaskManager.Api.exe` launcher the SDK generates. Launch the DLL through the (signed) `dotnet` host instead.

PowerShell:

```powershell
dotnet build
$env:ASPNETCORE_ENVIRONMENT = "Development"
$env:ASPNETCORE_URLS = "http://localhost:5171"
dotnet bin\Debug\net8.0\TaskManager.Api.dll
```

cmd:

```bat
dotnet build
set ASPNETCORE_ENVIRONMENT=Development
set ASPNETCORE_URLS=http://localhost:5171
dotnet bin\Debug\net8.0\TaskManager.Api.dll
```

Use the syntax that matches your shell: `set VAR=value` is cmd-only and silently sets nothing in PowerShell, which leaves the app without a JWT key. Both variables are required, because `launchSettings.json` is only read by `dotnet run`. (`dotnet run -p:UseAppHost=false` does *not* help: `dotnet run` still launches the `.exe`.)

## What's built

Every feature is complete end to end: the UI action calls the API, the list and stats update immediately without a refresh, and failures produce a visible message.

- **Auth.** Register and log in with JWT. Passwords are hashed with ASP.NET Identity's `PasswordHasher` (PBKDF2). Registering returns you to the login form with the address prefilled, so the new credentials get used once. If the API rejects a stored token, the app signs you out.
- **Ownership.** Every task query filters on the user ID in the token. Another user's task returns **404, not 403**, so the API never leaks which IDs exist.
- **Tasks.** Title, description, status (to do / in progress / done), priority, optional due date. *Add task* is the quick path (due today, medium priority, to do); *Detailed add* opens the full form. Edit prefills the same form; delete asks for confirmation; the circle toggles done.
- **Filters, search, sort.** Status, priority, debounced search, and four sort fields with an asc/desc toggle - all server-side.
- **Stats and grouping.** Open / due today / overdue / done, plus Overdue → Today → Next seven days → Later → No due date → Completed. Grouping applies when sorting by due date (the default); any other sort field shows one flat list, so the sort control always visibly wins.
- **Clear completed.** Bulk-deletes done tasks after a confirmation and reports how many.
- **Validation and error states.** Blank/whitespace/over-long titles, malformed dates, and unknown enum values are rejected by the API and surfaced as field-level errors; forms keep your input when a save fails.

## API

| Method | Route | Notes |
| --- | --- | --- |
| POST | `/api/auth/register` | 409 if the email is taken |
| POST | `/api/auth/login` | Returns a JWT (7-day expiry) |
| GET | `/api/tasks` | `status`, `priority`, `search`, `sortBy`, `sortDir` |
| GET | `/api/tasks/{id}` | |
| POST | `/api/tasks` | |
| PUT | `/api/tasks/{id}` | Full replace of editable fields |
| DELETE | `/api/tasks/{id}` | |
| GET | `/api/tasks/stats` | Requires `today=yyyy-MM-dd` |
| DELETE | `/api/tasks/completed` | Bulk-deletes done tasks, returns the count |

All `/api/tasks*` routes require `Authorization: Bearer <token>` and are scoped to the token's user.

## Tests

29 integration tests boot the real app (`WebApplicationFactory` + in-memory SQLite, real JWT auth, real validation pipeline - no mocks). They target the two things that would actually hurt if someone changed this code:

- **Ownership** (`OwnershipTests`): user A cannot read, edit, delete, list, clear, or count user B's tasks.
- **Validation** (`ValidationTests`): bad input is rejected, and nothing is stored.

There are **no frontend tests**. The effort went where the risk is; that is a gap I would close first, not a claim that the UI is machine-verified.

## Assumptions and trade-offs

**Due dates are calendar dates, not instants.** Stored as `DateOnly` (`yyyy-MM-dd`), with no timezone conversion anywhere. Because "overdue" and "due today" depend on the *user's* calendar, the client sends its local date (`GET /api/tasks/stats?today=2026-07-13`) rather than the server guessing; a missing or malformed `today` is a 400.

**One backend project, no repository layer.** Controllers use `DbContext` directly. An abstraction with exactly one implementation is complexity, not architecture; at this size the `DbContext` *is* the data layer. DTOs in `Contracts/` still keep entities off the wire.

**PUT is a full replace** of the editable fields, rather than PATCH-merge semantics. The UI always sends the complete task.

**Enums are strings only.** `allowIntegerValues: false`, so `"status": 99` is a 400 rather than silently stored garbage.

**`CompletedAt` is server-owned**, set when a task becomes done and cleared when it is reopened. Clients cannot forge it.

**Invalidate-and-refetch, not optimistic updates.** Simpler, instant at this scale, and it avoids a class of rollback bugs. The refetch also runs when a mutation *fails*, since a failure usually means the client's view is stale.

**The dev JWT signing key is committed** in `appsettings.Development.json`, clearly labelled, so a fresh clone runs with no setup. Startup fails loudly if no key is configured; in production it would come from a secret store.

## Deliberately left out

- **Pagination** - a personal task list is small, and the query already filters on an indexed `UserId`, so `Skip/Take` is mechanical to add later.
- **Refresh tokens / revocation** - a 7-day access token is enough here; the trade-off is that a stolen token cannot be revoked server-side.
- **Rate limiting on `/api/auth/*`** - the first thing I would add for a real deployment.
- **Concurrency control** - last write wins; two simultaneous edits to one task can clobber each other.
- **Frontend tests, optimistic updates, CI/CD, Docker, observability.**

## Scalability

The API is stateless (JWT, no server-side session), so it scales horizontally behind a load balancer as-is. The real limit is SQLite, a single-writer file database: because EF Core is the only thing touching the database, moving to Postgres is a provider and connection-string change. The list query is already indexed on `UserId`; under real load the next steps would be pagination, a composite index on `(UserId, DueDate)`, and caching the stats endpoint.

## With another day

1. Refresh tokens with revocation, plus rate limiting on the auth endpoints.
2. Frontend component tests (Vitest + Testing Library) for form validation, due-date grouping, and the auth redirects.
3. Pagination and optimistic concurrency (`rowversion`) on updates.
4. Recurring tasks - the `DateOnly` model makes this straightforward.

## Layout

```
ledger-api/
  TaskManager.Api/        # the API (Controllers, Models, Data, Contracts, Services)
  TaskManager.Api.Tests/  # xUnit integration tests
ledger-frontend/
  src/api/                # typed fetch client and endpoints
  src/auth/               # auth context (token storage, expiry handling)
  src/pages/              # AuthPage, TasksPage
  src/components/         # StatsBar, QuickAdd, FilterBar, TaskCard, modals, toast
  src/lib/                # date helpers and due-date grouping (timezone-safe)
```
