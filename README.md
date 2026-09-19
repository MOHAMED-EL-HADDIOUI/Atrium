<div align="center">

<img src="public/atrium-logo.svg" width="120" alt="Atrium logo" />

# Atrium

**A spatial collaboration OS for hybrid work.**

Documents, dashboards & meetings as persistent objects in a shared loft —  
walk in, gather around, get things done.

[![Stack](https://img.shields.io/badge/stack-TanStack_Start_+_React_19_+_Three.js-0c0c0e?style=for-the-badge&logoColor=ece8e0)](https://github.com/MOHAMED-EL-HADDIOUI/Atrium)
[![Auth](https://img.shields.io/badge/auth-Better_Auth_+_PGLite_+_Neon-a8b4be?style=for-the-badge)](https://github.com/MOHAMED-EL-HADDIOUI/Atrium)
[![License](https://img.shields.io/badge/license-private-16171c?style=for-the-badge)](https://github.com/MOHAMED-EL-HADDIOUI/Atrium)

[✨ Features](#-features) · [🚀 Quickstart](#-quickstart) · [🏗️ Architecture](#️-architecture) · [🔐 Auth](#-auth) · [🗄️ Database](#️-database)

</div>

---

## 🌌 What is Atrium?

Atrium turns hybrid work into a **place** instead of a pile of tabs. You enter a
3D loft rendered on canvas (Three.js), move with pointer-lock / touch controls,
and collaborate around persistent panels — docs, boards, meetings — that stay
where you left them.

| Start screen | Inside the loft |
|---|---|
| ![Start](screenshots/start.png) | ![Inside](screenshots/inside.png) |

## ✨ Features

- 🏢 **One persistent loft** — a shared spatial office, not ephemeral calls
- 🎭 **5 work contexts** — `open-floor` · `deep-work` · `standup` · `client-review` · `wrap-up`, each with its own layout & mood
- 🗺️ **Minimap + HUD** — zones, travel, rearrange the space live
- 🔊 **Spatial audio** — UI cues, mute control, headset-friendly
- 📱 **Desktop · mobile · headset** — touch-move mode + responsive overlay
- 🔐 **Real auth** — self-hosted Better Auth (Google / X via broker, email-password optional), per-user data scoping
- 🗄️ **Zero-config DB** — embedded PGLite locally, Neon Postgres in production, same SQL surface
- 🌙 **Crafted dark aesthetic** — Figtree + Newsreader, warm paper on near-black (`#0c0c0e` / `#ece8e0`)

## 🚀 Quickstart

```bash
npm install
npm run dev        # → http://localhost:8080
```

> ⚠️ Always start Vite through the npm scripts — they inject `.grok/app-env.json`
> (`VITE_*` flags) via `scripts/with-app-env.mjs`. Running `vite` directly
> causes auth dev/build divergence.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on `0.0.0.0:8080` |
| `npm run build` | `vite build` + `db:migrate` (deploy path) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Script unit tests + TS strip-types tests |
| `npm run lint` | ESLint |
| `npm run check:auth` | Verify dev/build `VITE_AUTH_ENABLED` agree |
| `npm run preview:restart` / `:stop` | Built-output QA preview on `:8081` |

Focused test runs:

```bash
node --test scripts/<name>.test.mjs
node --experimental-strip-types --test src/path/<name>.test.ts
```

## 🏗️ Architecture

```
src/
  routes/          # file-based TanStack Start routes (__root.tsx shell, / client-only)
  router.tsx       # createRouter + error boundary
  components/
    spatial/       # SpatialApp (canvas) + Overlay (HUD/start) + Minimap
    ui/            # shadcn / Radix primitives
  lib/
    spatial/       # engine, store, player, input, panels, audio, office, rearrange…
    auth/          # Better Auth client/server, middleware, guards, popup
    app-data/      # connector tools (Calendar, Drive…)
    db.ts          # server-only SQL surface (Neon ↔ PGLite)
server/
  middleware/      # Nitro middleware (PWA install page /?install=1)
migrations/        # the ONLY schema source (*.sql, non-recursive)
scripts/           # env wrapper, migrator, auth checks, preview, smoke tests
```

- **Routes** are file-based; `src/routeTree.gen.ts` is generated — never edit it.
- **Never** create `src/routes/auth/popup.tsx` — `/auth/popup` is served by the
  `authPopupPlugin` in `vite.config.ts`.
- **Nitro** `serverDir: "./server"` must stay — it wires the PWA middleware.
- Path alias `@/*` → `./src/*`.

## 🔐 Auth

Self-hosted Better Auth at `/api/auth/*`, tri-mode:

| Mode | When | Behavior |
|---|---|---|
| Deployed | `GROK_AUTH_*` + `BETTER_AUTH_URL` + `DATABASE_URL` | Real federated auth in Postgres |
| Preview | No injection | Real sign-in (baked preview client) in PGLite |
| Off (default) | `VITE_AUTH_ENABLED=false` | Shared `dev-user`, no DB |

Rules:

- Client: only `signIn()` / `signOut()` from `@/lib/auth/client` — never
  `authClient.signOut()` (orphans the preview bearer token).
- Server: `authMiddleware` on every per-user `createServerFn`, scope by `context.userId`.
- Guards: `useCurrentUserState()` is `null` while loading **and** signed out —
  always check `isPending` first (`RedirectToSignIn`).

## 🗄️ Database

- Schema lives **only** in `migrations/*.sql`. `migrations/auth/` is opt-in and
  inert until copied up (basename-keyed, so it never re-runs).
- `DATABASE_URL` set (trimmed) → **Neon** via `pg` pool; unset → **PGLite** WASM fallback.
- Query from server only: `getSql()` inside `createServerFn` handlers.
  `int8 → number`, `date → YYYY-MM-DD` on both backends.
- PGLite survives HMR, resets on dev-server restart. `getPglite()` throws on Neon.

## 🎨 Brand

| Token | Value |
|---|---|
| `bg` | `#0c0c0e` |
| `surface` | `#16171c` |
| `fg` (paper) | `#ece8e0` |
| `accent` | `#a8b4be` |
| Fonts | Figtree (sans) · Newsreader (display) |

Logo: `public/atrium-logo.svg` (favicon: `public/favicon.svg`).

---

<div align="center">

**Welcome back to the loft. 🏢✨**

Built with TanStack Start · React 19 · Vite 8 · Tailwind v4 · Three.js · Better Auth

</div>
