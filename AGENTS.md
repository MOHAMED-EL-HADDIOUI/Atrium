# AGENTS.md

Stack: TanStack Start + React 19 + Vite 8 + Tailwind v4 + Nitro (`vercel` preset). Path alias `@/*` → `./src/*`.

## Commands (use these exactly)

- `npm run dev` — dev server on `0.0.0.0:8080` (live-preview contract; don't change host/port). Never invoke `vite` / `npx vite` directly.
- `npm run build` — `vite build` then `db:migrate`. Never run `vite build` alone.
- `npm run typecheck` — `tsc --noEmit`.
- `npm test` — `node --test 'scripts/**/*.test.mjs'` + strip-types TS tests.
  - Single script test: `node --test scripts/<name>.test.mjs`
  - Single src test: `node --experimental-strip-types --test src/path/<name>.test.ts`
- `npm run lint` / `npm run check:auth` / `npm run preview:restart|stop` (`:8081` built-output QA preview; restart kills stale owner first).

All `dev` / `build` / `preview` traffic routes through `scripts/with-app-env.mjs`, which merges `.grok/app-env.json` (`VITE_`-prefixed keys only) into env before Vite starts. Bypassing it causes dev/build `VITE_AUTH_ENABLED` divergence (`npm run check:auth`, exit 1 = diverged).

## Routes / entrypoints

- File-based routes in `src/routes/` (`__root.tsx` shell + `AuthProvider` + `PreviewHostBridge`; `/` is client-only `ssr: false`). `src/routeTree.gen.ts` is generated — never edit (already eslint-ignored).
- Never create `src/routes/auth/popup.tsx` — `/auth/popup` is served by `authPopupPlugin` in `vite.config.ts` (must stay registered before `tanstackStart()`).
- Nitro `serverDir: "./server"` in `vite.config.ts` wires `server/middleware/*` (PWA install page `/ ?install=1`). Don't remove.

## Database — migrations are the only schema source

- Put schema in `migrations/*.sql` only. Both appliers are non-recursive: `migrations/auth/*.sql` is inert until copied up to `migrations/`. Applied keys are basenames, so a copied `0001_auth.sql` won't re-run. Never define tables inline in server functions.
- Backend: Neon (`pg` pool) when `DATABASE_URL` is set (trimmed; empty = unset), else embedded PGLite WASM. `npm run build` auto-runs `scripts/migrate.mjs` (skips without `DATABASE_URL`; PGLite self-migrates via `import.meta.glob` in `src/lib/db.ts`).
- PGLite data survives HMR but resets on dev-server restart. `getPglite()` throws on the Neon path.
- Query pattern (server-only): `getSql()` from `@/lib/db` inside `createServerFn` handlers. `src/lib/db.ts` throws in the browser — never import it from client code. `int8` → `number`, `date` → `YYYY-MM-DD` string on both backends (already normalized).

## Auth (Better Auth, self-hosted at `/api/auth/*`)

- Tri-mode: deployed = real federated auth (deployer-injected `GROK_AUTH_*` + `BETTER_AUTH_URL` + `DATABASE_URL`); preview = real sign-in via baked preview client + PGLite; off = shipped default `VITE_AUTH_ENABLED=false` → shared `dev-user`, no DB.
- Client: `authEnabled` / `signIn()` / `signOut()` from `@/lib/auth/client`. Never call `authClient.signOut()` directly (leaves preview bearer token attached). Never import `@/lib/auth/server` from client code (pulls in `pg` + secrets).
- Server: use `authMiddleware` from `@/lib/auth/middleware` on every per-user `createServerFn`, scope queries by `context.userId`. It throws `UnauthorizedError` (`"Unauthorized"`) when signed out. `requireUserId` fail-closes (throws) when auth is off AND `DATABASE_URL` is set — don't combine those.
- Guards: `useCurrentUserState()` returns `user: null` both while loading and signed out — always check `isPending` before redirecting (`RedirectToSignIn` in `@/lib/auth/gates`). Sign-out sequencing lives in `scripts/sign-out-plan.mjs` (shared + tested); OAuth initiation in `client.ts` must stay synchronous (popup privilege).

## Conventions

- `scripts/*.mjs` logic is imported by TS (`migration-plan.mjs`, `sign-out-plan.mjs` ← `src/lib/db.ts`, `client.ts`); `tsconfig` has `allowJs` + `checkJs` + `allowImportingTsExtensions` for this. Keep those modules dependency-light and unit-tested (`*.test.mjs` colocated).
- Prettier: double quotes, semicolons, `printWidth: 100`. ESLint: react-hooks + react-refresh; `_`-prefixed unused vars allowed, `any` allowed.
