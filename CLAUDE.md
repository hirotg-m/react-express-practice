# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A book-management practice system: `web/` (React + TypeScript, Vite) talks to `api/` (Express + TypeScript) backed by PostgreSQL. Node.js 22. The two apps are independent npm projects (no shared package/workspace) — always `cd` into `api/` or `web/` before running their scripts.

Full functional/API/DB spec lives in `docs/`:
- `docs/spec.md` — system overview, screens
- `docs/api.md` — endpoint-by-endpoint request/response contract
- `docs/database.md` — table definitions, ER overview

## Commands

### api/ (Express)

```bash
cd api
npm install
npm run dev         # tsx watch src/index.ts, http://localhost:3001
npm run build        # tsc -p tsconfig.json -> dist/
npm run typecheck    # tsc --noEmit
npm run test          # vitest run (all suites)
npx vitest run test/books.test.ts   # single suite
npx vitest run -t "returns 404"     # by test name
npm run lint          # eslint .
```

DB setup (schema only, no migration tool):

```bash
createdb books
psql books < api/db/schema.sql
```

`api/.env` (copy from `.env.example`) needs `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`.

### web/ (React + Vite)

```bash
cd web
npm install
npm run dev       # http://localhost:5173, proxies /api -> http://localhost:3001 (see vite.config.ts)
npm run build      # tsc -b && vite build
npm run lint       # eslint .
```

Both projects lint with ESLint using flat config (`eslint.config.js`) — `api/` was newly set up, `web/` had its earlier Vite-scaffolded `oxlint` config replaced. `.github/workflows/lint.yml` runs `npm ci && npm run lint` for both `api/` and `web/` (matrix job) on push to `feature/*` branches and on pull requests targeting `main`.

## Architecture

### api/

- `src/index.ts` loads `dotenv/config` and starts the server; `src/app.ts` builds the Express app (cors, json body parsing, route mounting) and is imported directly by tests without binding a port.
- Routes are one file per resource under `src/routes/`: `health.ts` (no auth), `auth.ts` (`POST /api/login`, `POST /api/logout`), `books.ts` and `users.ts` (full CRUD, mounted at `/api/books` and `/api/users`).
- `books.ts` and `users.ts` both call `.use(requireAuth)` at the top of the router, so every route in those files requires a JWT — auth is enforced per-router, not globally in `app.ts`.
- `src/middleware/auth.ts` verifies the `Authorization: Bearer <jwt>` header with `JWT_SECRET` and attaches the decoded payload to `req.auth`.
- No ORM/query builder — routes issue parameterized SQL directly via the `pg` `Pool` singleton in `src/db/pool.ts`. Unique-constraint violations (e.g. duplicate user email) are caught by checking `err.code === "23505"` (see `isUniqueViolation` in `users.ts`) and mapped to `409`.
- `users` PUT supports partial updates: `email` and `password` are both optional but at least one is required; the SQL `SET` clause is built dynamically from whichever fields are present, and `updated_at = now()` is always included. This is the pattern to follow for any future partial-update endpoint.
- Password hashing uses bcrypt (`SALT_ROUNDS = 10` in `users.ts`); JWTs are signed in `auth.ts` with `JWT_EXPIRES_IN` from env.

### api/test/

- Uses vitest + supertest against the real `app` (no server binding needed).
- The real `pg` pool is never used in tests. Every test file mocks `../src/db/pool.js` via `vi.mock` with a factory that dynamically imports `test/helpers/createTestPool.ts`, which spins up an in-memory Postgres with `pg-mem`, loads `api/db/schema.sql` into it, and returns a real `pg`-compatible `Pool` from `db.adapters.createPg()`. This gives integration-level coverage (real SQL, real constraints) without a running Postgres instance.
- Because `vi.mock` is per-test-file, each test file gets its own isolated in-memory DB; within a file, tests share state, so suites use `beforeEach` to `DELETE FROM` the relevant table(s) for isolation.
- `test/setup.ts` (wired via `vitest.config.ts` `setupFiles`) sets `JWT_SECRET`/`JWT_EXPIRES_IN`/`CORS_ORIGIN` defaults so routes and auth work without a real `.env`. Tests that need a valid token sign their own JWT with `jsonwebtoken` using this same `JWT_SECRET` rather than going through `/api/login`, except in `login_logout_health.test.ts` where the login flow itself is under test.
- Test files are grouped by resource: `login_logout_health.test.ts`, `users.test.ts`, `books.test.ts`.

### web/

- `App.tsx` holds the JWT in React state only (no persistence across reloads) and switches between `LoginPage` and `Dashboard` based on whether a token is present.
- `src/api.ts` is a thin `fetch` wrapper (`request<T>`) that sets `Authorization: Bearer <token>` when a token is passed, throws on non-2xx using the JSON `error` field from the API, and returns `undefined` for `204` responses. All API calls go through this module — don't call `fetch` directly from components.
- `Dashboard.tsx` composes one section component per screen action from `docs/spec.md` (list/register/lookup-by-id/delete-by-id), each with its own local state — there is no global store.
- Dev-server requests to `/api/*` are proxied to the api server via `vite.config.ts`; there is no CORS issue in dev because of this, but the api's `cors()` config (driven by `CORS_ORIGIN`) matters for any non-proxied access.
