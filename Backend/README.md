# Sunni Dawate Islami – Central Backend API

Production-grade REST API (Node.js · Express · MongoDB · Mongoose) that acts as the **single source of truth** for:

1. the **Admin Panel** (`/api/v1/admin/...`, `/api/v1/auth/...`)
2. the **Public Website** (`/api/v1/public/...`, `/api/v1/quran/...`)
3. the **Mobile Application** (`/api/v1/app/...`, `/api/v1/quran/...`)

One MongoDB database serves all three clients. Admins create/publish content; the website and mobile app only ever read **published** data through public endpoints.

---

## Table of contents

- [Requirements](#requirements)
- [Installation](#installation)
- [Environment variables](#environment-variables)
- [MongoDB setup](#mongodb-setup)
- [Development](#development)
- [Seed data](#seed-data)
- [Testing](#testing)
- [Production](#production)
- [Architecture](#architecture)
- [API structure](#api-structure)
- [Standard responses](#standard-responses)
- [Authentication](#authentication)
- [RBAC – roles & permissions](#rbac--roles--permissions)
- [File uploads & storage](#file-uploads--storage)
- [Search, pagination, filtering, sorting](#search-pagination-filtering-sorting)
- [Quran module](#quran-module)
- [Website CMS & mobile app CMS](#website-cms--mobile-app-cms)
- [Notifications](#notifications)
- [Audit logs & logging](#audit-logs--logging)
- [Deployment](#deployment)
- [Security considerations](#security-considerations)

---

## Requirements

| Tool    | Version                    |
|---------|----------------------------|
| Node.js | ≥ 18.17 (20/22 LTS recommended) |
| MongoDB | ≥ 6.0 (replica set recommended – required for transactions) |
| npm     | ≥ 9                        |

## Installation

```bash
cd backend
npm install
cp .env.example .env      # then edit the values
```

## Environment variables

All configuration comes from environment variables (see `.env.example`). Nothing is hard-coded. In production the process **refuses to start** if secrets are missing or shorter than 32 characters.

| Variable | Description |
|----------|-------------|
| `NODE_ENV` | `development` \| `test` \| `production` |
| `PORT` | HTTP port (default `5000`) |
| `PUBLIC_BASE_URL` | Public URL of this API (used for locally stored upload URLs) |
| `TRUST_PROXY` | Express `trust proxy` value when behind a proxy (`1`, `true`, `loopback`) |
| `MONGODB_URI` | MongoDB connection string (never logged) |
| `MONGODB_MAX_RETRIES` / `MONGODB_RETRY_DELAY_MS` | Connection retry policy |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Distinct random secrets (≥ 32 chars) |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | e.g. `15m`, `7d` |
| `COOKIE_SECRET` | Signs the HTTP-only refresh-token cookie |
| `COOKIE_SAME_SITE` | `lax` (default) \| `strict` \| `none` (cross-site admin panel over HTTPS) |
| `CORS_ORIGINS` | Comma separated list of allowed browser origins |
| `ADMIN_PANEL_URL` / `WEBSITE_URL` / `FRONTEND_URL` | Also added to the CORS whitelist; `ADMIN_PANEL_URL` is used in password-reset links |
| `MOBILE_APP_IDENTIFIER` / `REQUIRE_APP_IDENTIFIER` | Optional `X-App-Identifier` header check on `/api/v1/app` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Nodemailer transport (when unset, emails are only logged – never with tokens) |
| `BCRYPT_SALT_ROUNDS`, `MAX_LOGIN_ATTEMPTS`, `ACCOUNT_LOCKOUT_MINUTES`, `PASSWORD_RESET_EXPIRES_MINUTES` | Credential security |
| `JSON_BODY_LIMIT`, `URLENCODED_BODY_LIMIT` | Request size limits (default `1mb`) |
| `RATE_LIMIT_*_MAX` | Per-window limits for global / login / password reset / public / admin / upload |
| `STORAGE_PROVIDER` | `local` (default) or `cloudinary` |
| `UPLOAD_DIR`, `MAX_UPLOAD_MB_IMAGE|PDF|AUDIO|VIDEO` | Upload location & size limits |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Only for the Cloudinary provider (`npm install cloudinary`) |
| `NOTIFICATION_PROVIDER` | `noop` (default, simulated) or `fcm` (`npm install firebase-admin`) |
| `FCM_PROJECT_ID`, `FCM_SERVICE_ACCOUNT_PATH` | FCM credentials |
| `LOG_LEVEL`, `LOG_DIR`, `LOG_TO_FILE` | Structured logging |
| `ENABLE_API_DOCS`, `DOCS_USER`, `DOCS_PASSWORD` | Swagger UI (auto-enabled outside production; basic-auth protected in production) |
| `ENABLE_BACKGROUND_JOBS`, `NOTIFICATION_JOB_INTERVAL_MS` | Scheduled notification dispatcher / token cleanup |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Development seed credentials only |

Private environment variables are never returned by any endpoint.

## MongoDB setup

Local single-node replica set (recommended, enables transactions):

```bash
mongod --replSet rs0 --dbpath /path/to/data --bind_ip 127.0.0.1
mongosh --eval 'rs.initiate()'
# MONGODB_URI=mongodb://127.0.0.1:27017/sunni_dawate_islami?replicaSet=rs0
```

A standalone `mongod` also works: the transaction helper transparently falls back to non-transactional execution when the deployment does not support transactions.

MongoDB Atlas: paste the SRV connection string into `MONGODB_URI`.

Indexes are created **at start-up** (`createIndexes` for every model – only missing indexes are added, nothing is dropped). The server does not accept traffic before the database connection and index verification succeed.

## Development

```bash
npm run dev            # nodemon, uses MONGODB_URI from .env
npm run dev:memory     # no local MongoDB? boots a throw-away in-memory replica set
SEED=true npm run dev:memory   # ...and seeds it first
```

- Health check: `GET http://localhost:5000/health`
- Swagger UI: `http://localhost:5000/api/v1/docs` (raw spec: `/api/v1/docs.json`)

## Seed data

```bash
npm run seed           # idempotent – only fills empty collections
npm run seed:reset     # clears the seeded collections first
```

Seeds one development super admin plus clearly labelled **placeholder** content, news, events, lectures, centers, an announcement, default website sections and default app settings. Surah *metadata* (number/name) is inserted as **draft** records with a verification note; **no Quran text is seeded**. No real leadership or organisational claims are fabricated.

> Default credentials: `admin@sunnidawateislami.local` / `DevAdmin@12345`
> These are for local development only. Override with `SEED_ADMIN_*` and never reuse them in production. The script refuses to run when `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true`.

## Testing

```bash
npm test               # Jest + Supertest against an in-memory MongoDB replica set
npm run test:coverage
```

Suites cover authentication (login, lockout, refresh rotation & reuse detection, logout, password change/reset), RBAC, admin management, Quran, content/news/lectures/events/media/announcements/centers, website & app CMS, notifications, audit logs, validation, error handling (including production-safe 500s), rate limiting, CORS, uploads and public-API restrictions.

## Production

```bash
NODE_ENV=production npm start
```

Checklist:

- Set strong, distinct `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`.
- Configure `CORS_ORIGINS` / `ADMIN_PANEL_URL` / `WEBSITE_URL` (wildcards are never used).
- Run behind HTTPS (cookies are `Secure` in production) and set `TRUST_PROXY` accordingly.
- Use a replica set / Atlas, external storage (`cloudinary`) or a persistent volume for `UPLOAD_DIR`.
- Keep `ENABLE_API_DOCS=false` or protect docs with `DOCS_USER`/`DOCS_PASSWORD`.
- Ship `src/logs/*.log` (JSON) to your log platform; never log at `debug` in production.

## Architecture

```
Request → Route → Rate limit → Auth (requireAuth) → RBAC (requirePermission) → Validation → Controller → Service → Repository → Mongoose Model → MongoDB
```

```
src/
  app.js              Express app (security middleware, routes, error handling)
  server.js           Bootstrap: DB connect + index verification, graceful shutdown (SIGTERM/SIGINT)
  config/             env (validated), logger (Winston), database (retry/backoff), swagger
  constants/          roles, permissions, statuses, audit actions, website section schemas
  controllers/        thin HTTP handlers (CRUD controllers are generated from services)
  services/           business logic (auth, admin users, CrudService base, quran, website, app, notifications, uploads, storage & push abstractions)
  repositories/       data access (BaseRepository + specialised repositories)
  models/             Mongoose schemas with indexes, timestamps, validation
  routes/             versioned routers (auth / admin / public / app / quran)
  middlewares/        auth & RBAC, validation, rate limiting, upload, request hygiene, errors
  validators/         express-validator chains (body, params, query)
  utils/              ApiError, responses, pagination, query whitelisting, slugs, crypto, sanitisation, file-type detection, transactions, redaction
  jobs/               notification scheduler, refresh-token cleanup
  docs/               OpenAPI 3 specification
  logs/               app.log, error.log, audit.log (git-ignored)
tests/                Jest + Supertest suites
scripts/              seed.js, dev-with-memory-db.js
uploads/              local storage provider files (git-ignored)
```

Controllers stay thin; every mutation flows through a service that whitelists fields (`pick`), sanitises input, enforces business rules and writes an audit entry. Repositories isolate Mongoose. `CrudService` implements the shared publishable-content behaviour (slugs, publish/unpublish/archive, pagination, whitelisted filters/sorts, search, audit) and module services extend it (e.g. events add upcoming/past queries, announcements add "currently active").

## API structure

Base prefix: `/api/v1`

| Area | Prefix | Auth |
|------|--------|------|
| Authentication | `/auth` | public / bearer |
| Admin panel | `/admin/...` | bearer + permissions |
| Public website | `/public/...` | none (published data only) |
| Mobile app | `/app/...` | none (published data only, optional `X-App-Identifier`) |
| Quran | `/quran/...` (public) · `/admin/quran/...` (admin) | – / bearer |
| Health | `/health` | none |
| Docs | `/docs`, `/docs.json` | dev open / prod basic-auth |

Admin modules: `users`, `quran/pdf`, `quran/surahs`, `quran/ayahs`, `content`, `lectures`, `news`, `events`, `media`, `announcements`, `centers`, `website/:key`, `app/settings`, `notifications`, `logs`, `uploads/:kind`, `dashboard/stats`.

Standard admin CRUD: `GET /`, `POST /`, `GET /:id`, `PUT|PATCH /:id`, `DELETE /:id`, `POST /:id/publish|unpublish|archive` (events also `cancel`).

Public/mobile read-only: `content`, `news`, `lectures`, `events` (+ `/upcoming`, `/past`), `media`, `announcements` (active only), `centers`, `search?q=`, `website`, `website/:key`; mobile adds `app/settings` and `app/home` (composed home feed).

The complete request/response documentation lives in Swagger (`/api/v1/docs`).

## Standard responses

```json
{ "success": true,  "message": "Operation successful", "data": {}, "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 } }
{ "success": false, "message": "Validation failed", "errors": [ { "field": "title", "location": "body", "message": "title is required" } ], "code": "VALIDATION_ERROR" }
```

| Status | Meaning |
|--------|---------|
| 401 | `Authentication required` (missing/invalid/expired/revoked token) |
| 403 | `Insufficient permissions` / inactive account / CORS origin denied |
| 404 | `Resource not found` |
| 409 | Duplicate (email, surah number, ayah number…) |
| 413 / 415 | Payload too large / unsupported upload type |
| 422 | `Validation failed` with `errors[]` |
| 423 | Account temporarily locked |
| 429 | Rate limited |
| 500 | `Internal server error` – no stack traces or internals in production |

## Authentication

- `POST /auth/login` → access token (short-lived JWT, `Authorization: Bearer …`) + refresh token (returned in the body for mobile clients **and** set as a signed, HTTP-only, `SameSite` cookie scoped to `/api/v1/auth` for browsers).
- `POST /auth/refresh` → **rotation**: the presented refresh token is revoked and a new pair is issued. Presenting an already-rotated token is treated as theft: the whole token family is revoked (reuse detection). Refresh tokens are stored **hashed** (SHA-256) with TTL expiry.
- `POST /auth/logout` (`allDevices: true` revokes every session), `GET /auth/me`, `POST /auth/change-password` (invalidates all previous access + refresh tokens via a per-account `tokenVersion`), `POST /auth/forgot-password` (generic response, hashed one-time token, 30 min expiry, emailed link to `ADMIN_PANEL_URL/reset-password?token=…`), `POST /auth/reset-password`.
- Brute-force protection: failed attempts are counted per account (`MAX_LOGIN_ATTEMPTS` → lock for `ACCOUNT_LOCKOUT_MINUTES`), an aggressive per-IP login rate limiter counts failed logins only, and timing is equalised for unknown accounts.
- Every request re-loads the admin from the database, so suspensions, permission changes and password changes take effect immediately.
- Passwords are hashed with bcrypt; hashes and reset tokens are never serialised.

## RBAC – roles & permissions

Roles: `super_admin`, `content_manager`, `editor`, `media_manager`, `event_manager`.

Permissions (`module.action`): `quran.*`, `content.*` (+`publish`), `lectures.*`, `news.*` (+`publish`), `events.*` (+`publish`), `media.*`, `website.read|update`, `app.read|update|notify`, `users.*`, `settings.read|update`, `logs.read`.

Effective permissions = role defaults (`src/constants/roles.js`) ∪ explicitly granted `permissions[]`. Middlewares: `requireAuth`, `requireRole(...roles)`, `requirePermission(...all)`, `requireAnyPermission(...any)`. Authorization is enforced exclusively on the backend; role/permission/user fields sent by clients are ignored.

Admin management rules: only a super admin can assign `super_admin` or manage another super admin; nobody can grant permissions they do not hold; admins cannot change their own role/status or delete themselves; the last active super admin cannot be demoted, suspended or deleted; suspending or resetting a password revokes all of that admin's sessions.

## File uploads & storage

`POST /api/v1/admin/uploads/:kind` (`image | pdf | audio | video`, multipart field `file`, requires `media.create` or `quran.create`).

Validation chain: whitelisted extension → whitelisted MIME type → per-kind size limit (multer) → **magic-number content check** → SHA-256 checksum → random filename (`<ts>-<uuid>.<ext>`) in a per-kind folder. The original filename is only returned sanitised for display and never used on disk. Temporary files are removed on success and failure.

`StorageService` (`src/services/storage/`) abstracts the provider: `LocalStorageProvider` (served from `/uploads` with a restrictive CSP) or `CloudinaryStorageProvider` (lazy-loaded). Add an S3-compatible provider by implementing `upload/delete/getUrl`. Media, Quran PDFs and images are then registered via JSON endpoints using the returned `url`, `key`, `checksum`, `size` and `mimeType`. Binary data is never stored in MongoDB.

## Search, pagination, filtering, sorting

- `?page=1&limit=20` (limit capped at **100**); responses include `meta.page/limit/total/totalPages`.
- `?sort=-publishedAt,title` – only whitelisted fields are accepted, others fall back to the default sort.
- Filters are whitelisted per module (`status`, `category`, `featured`, `tag`, `city`, `language`, `speaker`, `type`, `from`, `to`, `timeframe=upcoming|past|ongoing` …). Only primitive values are accepted; operator injection (`?status[$ne]=…`) is rejected by validation and `express-mongo-sanitize`.
- `?q=` uses MongoDB **text indexes** for large collections (content, news, lectures, events, media) and escaped, length-limited regex for small ones (surahs, centers, admins). `GET /public/search?q=` returns bounded cross-module results.
- Public endpoints always force `status=published` (centers: `active`), strip internal fields (`createdBy`, `updatedBy`, `storageKey`…) and ignore client status filters.

## Quran module

Quran PDF metadata and structured Quran data are separate:

- **PDF** (`/admin/quran/pdf`, public `GET /quran/pdf`): upload the file via `/admin/uploads/pdf`, then register `title`, `version`, `fileUrl`, `fileSize`, `checksum`, `isActive`. Only one PDF is active at a time (activation runs in a transaction). The mobile app can bundle an approved PDF and compare `version`/`checksum` instead of downloading on every launch.
- **Surahs & Ayahs** (`/admin/quran/surahs`, `/admin/quran/ayahs`, public `/quran/surahs`, `/quran/surahs/:idOrNumber`, `/quran/surahs/:idOrNumber/ayahs`): unique surah numbers (1–114), unique `(surahId, ayahNumber)`, ayah numbers bounded by `totalAyahs`, cascading surah deletion in a transaction, `published` gating for public clients.

No Quran text is generated or seeded by this project; load verified content through the admin API.

## Website CMS & mobile app CMS

- Website sections (`homepage`, `navigation`, `footer`, `seo`, `about`, `mission`, `vision`, `values`, `leadership`, `contact`) are singleton documents. `PUT /admin/website/:key` merges only the fields defined for that section (`src/constants/website.js`); strings are stripped of HTML, `html` fields are sanitised, URLs validated. Public: `GET /public/website` and `/public/website/:key`.
- App settings (`/admin/app/settings`, public `/app/settings`): home sections, featured content/lectures/events, banners (with date windows), latest & minimum supported versions per platform, force update, maintenance mode, store URLs. `GET /app/home` composes the home feed from the enabled sections.

## Notifications

`Notification` documents move through `draft → scheduled → sending → sent | failed | cancelled`. `POST /admin/notifications/:id/send` dispatches immediately; scheduled ones are picked up atomically by the background job. `NotificationService` (`src/services/notification/`) abstracts the provider: the default `noop` provider **never sends real pushes** (results are flagged `simulated: true`); the `fcm` provider scaffold plugs in Firebase Cloud Messaging without touching the rest of the application.

## Audit logs & logging

- `AuditLog` records login/logout/failed logins/token reuse, create/update/delete, publish/unpublish/archive, status & permission changes, settings changes, uploads and notification sends with admin, IP, user agent and redacted metadata. Query via `GET /admin/logs` (`logs.read`).
- Winston JSON logs: `app.log`, `error.log`, `audit.log` (separate channel). A redaction formatter masks passwords, tokens, authorization/cookie headers, secrets and OTPs; request logs never include headers or bodies and mask `token=` query parameters.

## Deployment

Any Node.js host works (PM2, Docker, systemd, Render, Railway…). Example Dockerfile:

```Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "src/server.js"]
```

Use `/health` for liveness/readiness (`503` + `"database": "disconnected"` when MongoDB is unavailable). The process handles `SIGTERM`/`SIGINT`: stops jobs, closes the HTTP server, closes MongoDB, then exits (forced after 10 s).

## Security considerations

- Helmet security headers, strict CORS whitelist (no `*`; requests without an `Origin` – native apps, server-to-server – are allowed), `x-powered-by` disabled.
- Layered rate limiting (global, public, admin, login, password reset, upload) with standard `RateLimit-*` headers.
- JSON/urlencoded body limits, multipart limits, parameter-pollution protection, MongoDB operator sanitisation, strict Mongoose schemas, ObjectId validation before any query, whitelisted filters/sorts/fields (no mass assignment).
- XSS-aware sanitisation: rich-text fields go through `sanitize-html`; plain-text fields are stripped of tags. Rendering clients must still escape output.
- Short-lived access JWTs (`iss`/`aud` validated, HS256 only), hashed refresh tokens with rotation + reuse detection, per-account token versioning, HTTP-only/`Secure`/`SameSite` signed cookies, bcrypt password hashing, account lockout.
- Uploads: extension + MIME + magic-number validation, random filenames, no executables, private temp directory, restrictive CSP on served files.
- Production error responses never expose stack traces, MongoDB details, file paths or secrets; development responses include a separate `debug` block.
- Secrets only come from the environment; `.env`, logs and uploads are git-ignored.
