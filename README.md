# PulseTrack

PulseTrack is an event analytics dashboard with a React/Vite frontend and an Express/PostgreSQL API.

## Requirements

- Node.js 20 or newer
- PostgreSQL (Supabase is supported)
- A Supabase project for email/password authentication, or another issuer that signs compatible JWTs

## Local setup

1. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` and JWT verification settings.
2. Copy `frontend/.env.example` to `frontend/.env` and set the public Supabase URL and anon key.
3. Apply the base schema and migrations to the target PostgreSQL database. Run the SQL in `backend/supabase_migration.sql`, followed by the numbered files in `backend/migrations/`.
4. Install and run each app in separate terminals:

```sh
cd backend && npm ci && npm start
cd frontend && npm ci && npm run dev
```

Open the Vite URL printed in the frontend terminal. Sign in or create an account through Supabase Auth. The frontend stores access and refresh tokens in browser local storage; protect the app from cross-site scripting and use HTTPS in every deployed environment.

## Environment

The backend accepts HS256 JWTs signed with `JWT_SECRET` or `SUPABASE_JWT_SECRET`. For Supabase asymmetric RS256 or ES256 access tokens, set `SUPABASE_URL` or `JWT_JWKS_URL`; public signing keys are cached for five minutes. Optional `JWT_ISSUER` and `JWT_AUDIENCE` further constrain accepted tokens. Production startup fails when the database or JWT verification configuration is missing.

`CORS_ORIGINS` is a comma-separated list of allowed browser origins in production. It is intentionally permissive in development and test mode. Never put server secrets in frontend environment variables.

## Validation

```sh
cd backend && npm test
cd backend && npm run test:load
cd frontend && npm test
```

The backend integration and load suites use an in-memory mock database and signed test JWTs. They validate application behavior and contracts, not PostgreSQL query compatibility, migrations, RLS behavior, or real database performance. The frontend `npm test` runs a production build smoke check; it is not a browser interaction suite.

## API overview

- `POST /v1/track` and `POST /v1/track/batch`: public event ingestion, authorized by project public key
- `POST /v1/identity/identify`: authenticated identity stitching
- `/v1/analytics/*`: authenticated analytics and project management
- `/v1/cohorts`: authenticated cohort management
- `/health`: process liveness
- `/ready`: database readiness
- `/metrics`: Prometheus metrics

The dashboard and analytics endpoints require a valid signed access token. Event ingestion uses the project's public key and should be rate limited at the edge for high traffic.

## Production deployment and real SQL verification
Use the repository root in Vercel (not only frontend/); the root vercel.json routes /api/* to Express and all other traffic to Vite. Configure DATABASE_URL and Supabase JWT verification on the backend; configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for the frontend build. Apply 004_event_id.sql before enabling the updated ingestion service. The existing database is not changed by local tests. Configure CORS_ORIGINS with the exact external application origins permitted to send SDK events. The built SDK is served from /pulsetrack-sdk.js; initialize it with the deployed /api/v1 URL. For a disposable local PostgreSQL database named pulse_audit, apply the base schema and migrations and run node tests/postgres_audit.js from backend/. This validates real SQL and authorization separately from mock tests.
