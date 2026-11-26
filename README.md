# Obscura

> Zero-Knowledge-Oriented Encrypted File Sharing via Secure Temporary Links.

Obscura lets a sender upload one or more files that are encrypted in the browser before they leave the device, share a single link that carries the decryption key in its URL fragment, and let a recipient open that link and decrypt the payload locally without ever creating an account. The backend only ever stores opaque ciphertext and metadata; the encryption key is generated client-side, never transmitted to the server, and lives only in the part of the URL that browsers refuse to send.

This repository is a two-package workspace:

- `client/` — Next.js 16 web application (App Router, React 19, client-side crypto pipeline)
- `Backend/` — Express 5 + TypeScript REST API (Prisma, PostgreSQL, S3-compatible storage, Stripe, pg-boss)

## Table of Contents

- [Obscura](#obscura)
	- [Table of Contents](#table-of-contents)
	- [1. Product Overview](#1-product-overview)
	- [2. Repository Layout](#2-repository-layout)
	- [3. Architecture at a Glance](#3-architecture-at-a-glance)
	- [4. Tech Stack](#4-tech-stack)
		- [Client (`client/`)](#client-client)
		- [Backend (`Backend/`)](#backend-backend)
	- [5. Zero-Knowledge Guarantee](#5-zero-knowledge-guarantee)
	- [6. Backend — Express REST API](#6-backend--express-rest-api)
		- [Bootstrap (`Backend/src/server.ts`)](#bootstrap-backendsrcserverts)
		- [Middleware chain (`Backend/src/app.ts`)](#middleware-chain-backendsrcappts)
		- [Modules](#modules)
		- [Library modules](#library-modules)
		- [Validation](#validation)
		- [Error model](#error-model)
	- [7. Client — Next.js Application](#7-client--nextjs-application)
		- [Routes (`client/app/`)](#routes-clientapp)
		- [Edge middleware (`client/proxy.js`)](#edge-middleware-clientproxyjs)
		- [Components (`client/components/`)](#components-clientcomponents)
		- [Pure utilities (`client/lib/`)](#pure-utilities-clientlib)
		- [Design system (`client/app/globals.css`)](#design-system-clientappglobalscss)
		- [Performance and bundle hygiene](#performance-and-bundle-hygiene)
	- [8. Shared API Contract](#8-shared-api-contract)
		- [Authentication (`/api/auth/*`)](#authentication-apiauth)
		- [User profile (`/api/v1/user/*`)](#user-profile-apiv1user)
		- [Shares (`/api/v1/shares/*`)](#shares-apiv1shares)
		- [Public access (`/api/v1/public/*`)](#public-access-apiv1public)
		- [Subscriptions (`/api/v1/subscriptions/*`)](#subscriptions-apiv1subscriptions)
		- [Operational](#operational)
	- [9. Data Model](#9-data-model)
	- [10. Subscription Tiers](#10-subscription-tiers)
	- [11. Environment Variables](#11-environment-variables)
		- [Client (`client/.env.example`)](#client-clientenvexample)
		- [Backend (`Backend/.env.example`)](#backend-backendenvexample)
	- [12. Local Development](#12-local-development)
		- [Prerequisites](#prerequisites)
		- [Backend](#backend)
		- [Client](#client)
	- [13. Build and Deployment](#13-build-and-deployment)
		- [Backend](#backend-1)
		- [Client](#client-1)
	- [14. Project Scripts](#14-project-scripts)
		- [`client/package.json`](#clientpackagejson)
		- [`Backend/package.json`](#backendpackagejson)
	- [15. Documentation, Tooling, and Postman](#15-documentation-tooling-and-postman)
	- [16. Operational Notes](#16-operational-notes)
	- [17. Security and Trust Boundaries](#17-security-and-trust-boundaries)
	- [18. License](#18-license)

## 1. Product Overview

Obscura is built around three invariants:

- The server cannot derive plaintext, file names, or the content encryption key from anything it holds.
- File bytes are uploaded and downloaded directly between the browser and object storage using presigned URLs. The API never proxies file data.
- Lifecycle controls (expiry, use limit, revocation) are enforced atomically in the database, and access is denied the moment any of them flips.

A complete sender-to-recipient flow:

1. The sender signs in, picks files, configures an expiry window and (optionally) a use limit, and clicks Encrypt and Upload.
2. The client generates a 32-byte Content Encryption Key (CEK), encrypts the payload with XChaCha20-Poly1305 in `secretstream` mode, slices the ciphertext into 16 MiB parts, and uploads each part directly to storage via presigned PUT URLs.
3. The client calls `POST /api/v1/shares/:id/complete` with the part list. The API finalizes the multipart upload, marks the share `ACTIVE`, and returns the share identifier.
4. The client builds the share URL as `${APP_BASE_URL}/s/${shareId}#${base64url(CEK)}` and the sender copies it.
5. The recipient opens the link. The fragment is read in JavaScript only — it never crosses the network. The recipient page requests metadata from `GET /api/v1/public/shares/:id` (no use consumed), then `POST /api/v1/public/shares/:id/download` to consume a use and obtain a presigned GET URL.
6. A module Web Worker streams the ciphertext, validates the object header, runs `crypto_secretstream_xchacha20poly1305_pull` per chunk, accumulates the plaintext, and either emits a single file or unzips a multi-file archive with `fflate`.
7. The recipient downloads the decrypted files. The original filenames are recovered from inside the ZIP (multi-file) or constructed from the share ID (single-file).

The sender can revoke the share at any time, which flips the share status, deletes the storage object, and causes every subsequent public access to fail with `SHARE_REVOKED`.

## 2. Repository Layout

```
Obscura/
├── client/                  Next.js 16 frontend (App Router, React 19)
│   ├── app/                 Routes (marketing, auth, dashboard, public share)
│   ├── components/          UI primitives, feature components, layouts
│   ├── lib/                 Pure utilities (api, crypto, pipeline, download, hooks)
│   ├── public/              Static assets (icons, OG images, robots)
│   ├── proxy.js             Edge middleware (auth gating)
│   ├── next.config.js
│   ├── eslint.config.mjs
│   ├── postcss.config.mjs
│   └── package.json
│
├── Backend/                 Express 5 + TypeScript REST API
│   ├── src/
│   │   ├── app.ts           Express app composition
│   │   ├── server.ts        Bootstrap (Prisma, seed, pg-boss, listen)
│   │   ├── config/          Environment configuration
│   │   ├── lib/             Shared infrastructure (auth, prisma, r2, stripe, tiers, openapi, ...)
│   │   ├── middleware/      Auth, validation, error, notFound
│   │   ├── modules/         user, shares, access, subscriptions
│   │   ├── jobs/            pg-boss scheduler and cleanup
│   │   ├── templates/       Email HTML templates
│   │   └── utils/           catchAsync, sendResponse, AppError, seed
│   ├── api/index.ts         Vercel entrypoint (re-exports src/app)
│   ├── prisma/
│   │   ├── schema/          Split Prisma schema (one file per model)
│   │   └── migrations/      SQL migrations + lock
│   ├── generated/prisma/    Generated Prisma client (output target)
│   ├── obscura_postman_collection.json
│   ├── tsup.config.ts
│   ├── prisma7.config.ts
│   ├── vercel.json
│   └── package.json
│
├── Obscura-Architecture-Design-Document.md  Stale design draft (do not trust)
└── README.md                This file
```

## 3. Architecture at a Glance

```mermaid
flowchart TB
    subgraph Browser["Browser (Sender)"]
        WW["Web Worker pipeline<br/>libsodium secretstream"]
    end

    subgraph Client["Next.js client (App Router)"]
        Next["React 19 UI<br/>SWR / axios"]
    end

    subgraph Storage["Cloudflare R2 / S3 gateway<br/>objects/&#123;shareId&#125;"]
        R2["Presigned PUT (multipart)<br/>Presigned GET (15 min)"]
    end

    subgraph API["Express API (Backend/)"]
        Express["Better Auth &middot; Zod &middot; Prisma &middot; pg-boss<br/>S3 SDK &middot; Stripe SDK &middot; Nodemailer"]
    end

    DB[("PostgreSQL<br/>(Neon in production)")]
    Stripe["Stripe Billing<br/>(Checkout, Portal, Webhooks)"]

    WW -- "presigned PUT (multipart)" --> R2
    Next -- "presigned GET" --> R2
    Next <-- "JSON over HTTPS<br/>(cross-origin, credentials)" --> Express
    Express --> DB
    Express --> Stripe
```

The browser is the trust boundary. The server is the policy boundary. Storage is a private bucket of opaque blobs.

## 4. Tech Stack

### Client (`client/`)
- Next.js 16.3.5 (App Router), React 19.3.0
- Tailwind CSS 4 (`@theme`), PostCSS via `@tailwindcss/postcss`
- SWR 2.5.1, axios 1.20.0, react-hook-form 7.88.0
- libsodium-wrappers-sumo 0.8.4, fflate 0.8.3
- lucide-react, sonner 2, recharts 3, cobe 2
- better-auth 1.7.5 (React client)
- ESLint flat config + Prettier

### Backend (`Backend/`)
- Node.js, Express 5.2.1, TypeScript 6
- Prisma 7 + `@prisma/adapter-pg` (PostgreSQL via `pg`)
- better-auth 1.1.18 with Prisma adapter, Nodemailer (Gmail SMTP)
- Stripe 22 SDK
- AWS SDK for S3 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) for S3-compatible storage
- pg-boss 12 for background jobs (shares expiry and stale upload reaping)
- Helmet, CORS, cookie-parser, jsonwebtoken, bcrypt, zod 4, nanoid
- `@asteasolutions/zod-to-openapi` for OpenAPI 3.1 generation
- tsup for ESM/CJS bundling, tsx for development

## 5. Zero-Knowledge Guarantee

The architecture is designed so that the server can never derive plaintext or the content key from the data it stores:

- The CEK is generated in the browser with `crypto_secretbox_keygen` and never leaves the device except inside the URL fragment of the share link.
- URL fragments are not transmitted by browsers (not in the request line, not in `Referer`, not in server logs). They are read by JavaScript with `window.location.hash`.
- File bytes are uploaded and downloaded directly between the browser and storage using presigned URLs. The API never sees ciphertext in flight.
- The API stores no filename, no MIME type, no plaintext size, no sender IP, and no recipient IP. The only per-share metadata it persists is share identifier, owner, object key, multipart upload id, status, ciphertext size, file count, use counter, expiry, and timestamps.
- XChaCha20-Poly1305 in `secretstream` mode is used for chunked authenticated encryption. Each 1 MiB plaintext chunk is encrypted to a 1 MiB + 17 bytes ciphertext chunk. The final chunk carries `TAG_FINAL`. Any tampering, reordering, duplication, or truncation fails `secretstream_pull` and the recipient aborts without surfacing partial output.
- The recipient page reads the fragment in a client component and only after a `useIsClient` gate, so a server-rendered HTML never touches the key.

A residual limitation inherent to all browser-delivered E2EE: because the client code is served by the platform itself, a malicious or compromised server could ship JavaScript that exfiltrates the fragment key. The Obscura stack mitigates this with strict Content Security Policy, no third-party scripts on `/s/*`, and a public security page that states the limitation plainly. Users should treat the share link as the secret.

## 6. Backend — Express REST API

### Bootstrap (`Backend/src/server.ts`)

1. Load config (Zod-validated environment, see `Backend/src/config/index.ts`).
2. Connect to the database with Prisma.
3. Run `seedAll()` (admin, pro tester, free tester accounts) — idempotent.
4. Start `pg-boss` and register cleanup jobs.
5. `app.listen(PORT)`.

`Backend/api/index.ts` is a one-line re-export of the Express app for Vercel's `@vercel/node` adapter.

### Middleware chain (`Backend/src/app.ts`)

The application applies (in order): `helmet` (CSP disabled, HSTS still on), CORS with explicit allowlist of dev and production origins plus wildcard on `*.vercel.app`, JSON body parser, cookie parser, Better Auth handler at `/api/auth/*`, module routers for `/api/v1/user`, `/api/v1/shares`, `/api/v1/public`, `/api/v1/subscriptions`, health and root endpoints, and finally `globalErrorHandler` and `notFound`.

### Modules

- `modules/user/` — profile read/update, account deletion (with password confirmation and cascade to shares, sessions, accounts, subscription, R2 object cleanup).
- `modules/shares/` — `createShareController` (initiate multipart, return presigned PUT URLs), `completeShareController` (finalize multipart, flip status to `ACTIVE`), `getUserSharesController` (list with lazy expiry sweep), `revokeShareController` (mark `REVOKED` and delete object). Tier limits are checked against the caller's subscription in the service layer.
- `modules/access/` — `getShareMetadataController` (no use consumed), `consumeShareAccessController` (atomic `usedCount + 1` with status, expiry, and use-limit predicates in a single `UPDATE ... RETURNING` statement, then issues a 15-minute presigned GET URL and a 30-minute JWT `grantToken`), `resumeDownloadController` (verifies the `grantToken` and re-issues a fresh presigned URL without consuming another use).
- `modules/subscriptions/` — Stripe Checkout session creation, Customer Portal session creation, webhook receiver (signature-verified, idempotent on `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`).

### Library modules

- `lib/auth.ts` — Better Auth instance: bearer plugin, Prisma adapter, duplicate-email pre-hooks, Nodemailer Gmail transporter, Google OAuth (configurable), email verification and password reset hooks, custom `changeEmail` flow. Email links target the configured `APP_URL` so reset / verify tokens always land on the frontend.
- `lib/prisma.ts` — Prisma 7 client with `@prisma/adapter-pg` driver adapter.
- `lib/r2.ts` — S3 client configured for any S3-compatible endpoint (Cloudflare R2 in production, Storj gateway in development). Exports `createMultipartUpload`, `getPresignedPartUrl` (1 h TTL), `completeMultipartUpload`, `abortMultipartUpload`, `verifyObjectExists`, `getPresignedDownloadUrl` (15 min TTL), `deleteObjectFromR2`. Endpoint resolution accepts a full URL or constructs `https://<account>.r2.cloudflarestorage.com`.
- `lib/stripe.ts` — Stripe SDK client (placeholder key fallback for boot).
- `lib/tiers.ts` — Tier table (`FREE`: 250 MB / 12 h / 3 active shares; `PRO`: 2 GB / 7 d / 25 active shares). The architectural document references a future `ULTRA` tier (5 GB / 30 d / 75 shares); the implementation currently enforces `FREE` and `PRO` only.
- `lib/errors.ts` — `AppError` (status, code, message, meta) and the canonical `ErrorCodes` enumeration used by the client error humanizer.
- `lib/openapi-bootstrap.ts`, `lib/openapi-schemas.ts`, `lib/openapi.ts`, `lib/better-auth-openapi.ts`, `lib/swagger.ts` — OpenAPI 3.1 generation from Zod schemas, including a hand-maintained mirror of Better Auth's `/api/auth/*` routes. The result is served at `/docs` (Swagger UI) and `/openapi.json`.
- `jobs/boss.ts` — pg-boss instance bound to the same Postgres database.
- `jobs/cleanup.ts` — `expire-shares-job` runs every 10 minutes (`*/10 * * * *`), marks expired `ACTIVE` shares `EXPIRED` and deletes their objects; also marks `UPLOADING` shares older than 2 hours as `FAILED` and aborts the multipart uploads.

### Validation

Every request body, query, and param is validated by Zod (`middleware/validateRequest.ts`). The same schemas are decorated with `.openapi()` metadata and aggregated into the OpenAPI document, so the public spec is never out of sync with the runtime contract.

### Error model

All error responses share the shape `{ success, statusCode, name, message }`. In `development` the error name and stack are included; in production they are normalized to `Internal Server Error`. Prisma errors are translated to user-safe messages (`P2002` → duplicate key, `P2025` → record not found, `P1001` → database unreachable, and so on).

## 7. Client — Next.js Application

### Routes (`client/app/`)

| Path | Type | Notes |
| --- | --- | --- |
| `/` | Public, App-Router group `(root)` | Marketing landing with banner, features, how-to-use, pricing, FAQ, footer. JSON-LD `WebApplication` injected from `landing-seo.js`. |
| `/login` | Public, `GuestGuard` | Sign-in form with forgot-password modal. |
| `/signup` | Public, `GuestGuard` | Registration with password strength meter and confirm field. |
| `/reset-password` | Public, `GuestGuard` | Reads `?token=` and calls Better Auth's reset endpoint. |
| `/verify-email` | Public | Auto-validates `?token=`, supports resend and sign-out. |
| `/dashboard` | Authed, `AuthGuard` | KPI grid, capacity card, recent shares table, upgrade banner. |
| `/dashboard/share` | Authed, `AuthGuard` | Hosts the lazy `ShareForm`. |
| `/dashboard/shared` | Authed, `AuthGuard` | Lists past shares, supports optimistic revoke. |
| `/dashboard/settings` | Authed, `AuthGuard` | Tabbed (general, subscription) via `?tab=`. |
| `/s/[shareId]` | Public | Recipient decryption. Reads the `#<CEK>` fragment, fetches metadata, consumes a use, streams and decrypts in a Web Worker. |

Per-route SEO files (`landing-seo.js`, `login-seo.js`, `signup-seo.js`) export a `metadata` object and a `structuredData` object. The `StructuredData.jsx` helper injects JSON-LD as escaped script children (no `dangerouslySetInnerHTML`). `sitemap.js` returns three entries (root, signup, login) with the production host. `robots.txt` (in `public/`) allows the entire site but disallows `/dashboard/*`, `/verify-email`, `/reset-password`, and `/s/`.

### Edge middleware (`client/proxy.js`)

A Next.js middleware that probes `${API_BASE_URL}/api/auth/get-session` with the incoming cookies, treats any non-2xx as anonymous, and redirects:
- anonymous users away from `/dashboard/*` to `/login?redirectTo=<originalPath>`,
- unverified signed-in users to `/verify-email`,
- signed-in users away from `/login`, `/signup`, `/reset-password` to `/dashboard` (or `/verify-email` if unverified).
- It explicitly bypasses `/api/auth` and `/api/v1` so it never doubles as an auth proxy.

### Components (`client/components/`)

- `auth/` — `AuthGuard`, `GuestGuard`. Both render `FullPageLoader` while SWR is pending to avoid a flash of unauthenticated content.
- `dashboard/` — `DashboardShell`, `Sidebar`, `MobileNav`, `OverviewClient`, `SettingsClient`, `SharedClient`, `PaymentSuccessBanner`, `StatusBadge`.
- `layouts/` — Marketing sections (`Banner`, `Features`, `HowToUse`, `Pricing`, `FAQ`, `Navbar`, `Footer`, `Container`, `AuthShell`, `LazyCobeGlobe`).
- `providers/SWRProvider.jsx` — Single global SWR fetcher (`api.get(url).then(r => r.data)`), 10 s dedupe, 3 retries, focus revalidation, error retry.
- `share/` — `FileDropzone`, `ShareForm`, `useEncryptShare` (the encryption + upload hook), `LazyShareForm`.
- `ui/` — `Card`, `Modal`, `ConfirmDialog`, `PasswordInput`, `Spinner`, `Logo`, plus shared icon helpers.
- `billing/` — Reserved directory for future billing surfaces (currently empty).

### Pure utilities (`client/lib/`)

- `api.js` — Two axios instances (`api` with credentials, `publicApi` without) sharing a response interceptor that unwraps `{ success, data }` envelopes and normalizes errors into real `Error` instances with `code` and `status`. The `putBlob` helper sets `Content-Type: application/octet-stream`, `maxRedirects: 0`, and a pass-through `transformRequest` so axios does not JSON-encode the binary.
- `auth-client.js` — Better Auth React client (re-exports `signIn`, `signUp`, `signOut`, `useSession`, `resetPassword`).
- `env.js` — Exposes `API_BASE_URL`, `APP_BASE_URL` (browser-only), and `SERVER_APP_URL` (server-only).
- `crypto/keys.js`, `crypto/format.js`, `crypto/sodium.js` — Lazy libsodium loader, CEK encode/decode (base64url, no padding), and the on-wire container format constants (`OBSC` magic, `FORMAT_VERSION = 2`, `WRAPPED = 0x01` flag, `CHUNK_SIZE = 1 MiB`, `CRYPTO_ABYTES = 17`, `HEADER_SIZE = 32`).
- `pipeline/main.js` — The single Web Worker that zips (`fflate`), chunks (1 MiB), encrypts (`secretstream_xchacha20poly1305_push`), and slices (16 MiB parts). The pipeline `yieldToMain` between iterations so the UI stays responsive and respects an `AbortSignal` at every chunk.
- `pipeline/client.js`, `components/share/useEncryptShare.js` — Main-thread wrapper around the pipeline plus the presigned PUT loop with three-attempt exponential backoff (1 s, 3 s, 9 s) and a separate `useAbort` controller.
- `download/worker.js` — Module Web Worker for the recipient. Validates the 32-byte object header, runs `secretstream_xchacha20poly1305_init_pull`, drains the stream with 100 ms-throttled progress, and either emits a single file (unwrapped) or unzips a multi-file share (`fflate` `unzipSync`).
- `download/useDownloadShare.js`, `download/index.js` — Hook + REST helpers for the recipient flow.
- `useIsClient.js`, `useTier.js`, `useEditableField.js` — Hydration flag, SWR-backed tier limits with FREE fallback, inline-edit toggle around `react-hook-form`.
- `format.js`, `formatError.js`, `time.js`, `text.js`, `redirect.js`, `fieldClasses.js`, `passwordStrength.js`, `signOut.js`, `shares.js`, `subscriptions.js`, `user.js` — Small single-purpose helpers.

### Design system (`client/app/globals.css`)

A six-token CSS-variable palette:

- `--primary: #ffffff` (headings and primary text)
- `--secondary: #b9b7d0` (secondary text and dimmed labels)
- `--tertiary: #f2ae70` (accent orange — CTAs, focus, highlights)
- `--quaternary: #303047` (surfaces, borders, dividers)
- `--background: #171625` (app background)
- `--input-bg: #1d1b2c` (form fields, cards)

Tailwind 4 reads the palette through `@theme`, so utilities like `bg-tertiary`, `text-secondary`, and `border-quaternary/60` work directly. Two component classes (`.btn-primary`, `.btn-secondary`) are defined under `@layer components`. Sonner toast colors are wired to the same tokens. Two Google fonts are loaded once at the root: `Bricolage_Grotesque` (headings, mapped to `--font-bricolage`) and `Instrument_Sans` (body, mapped to `--font-instrument`).

### Performance and bundle hygiene

- Three heavy surfaces are split with `next/dynamic` (`LazyCobeGlobe`, `LazyShareForm`, and the dynamic imports inside `useEncryptShare` for `crypto/keys.js`, `pipeline/client.js`, `shares.js`, `env.js`).
- `experimental.optimizePackageImports` in `next.config.js` enables tree-shaking for `lucide-react`, `sonner`, `better-auth`.
- `next/image` is configured for AVIF + WebP first, an explicit `deviceSizes` and `imageSizes` array, and a one-year `minimumCacheTTL`.
- `/api/:path*` is rewritten to `API_PROXY_TARGET` so the client and the API can share a single origin in production.
- `pnpm-workspace.yaml` opts out of `sharp` and `unrs-resolver` native builds to keep CI reproducible.

## 8. Shared API Contract

The client calls the API over JSON, cross-origin, with cookie-based sessions. All routes are documented in `Backend/lib/openapi.ts` and rendered at `/docs`.

### Authentication (`/api/auth/*`)

Better Auth owns these routes entirely. The relevant ones are: `POST /api/auth/sign-up/email`, `POST /api/auth/sign-in/email`, `POST /api/auth/sign-out`, `GET /api/auth/get-session`, `POST /api/auth/forget-password`, `POST /api/auth/reset-password`, `POST /api/auth/change-password`, `POST /api/auth/change-email`, `POST /api/auth/send-verification-email`, `GET /api/auth/verify-email`, `GET /api/auth/sign-in/social`, `GET /api/auth/callback/google`.

### User profile (`/api/v1/user/*`)

- `GET /api/v1/user/me` — current profile and subscription snapshot.
- `PATCH /api/v1/user/me` — update display name.
- `DELETE /api/v1/user/me` — request account deletion (password confirmation required; cascades to shares, sessions, accounts, subscription, R2 objects).
- `GET /api/v1/user/delete-confirm` — confirm deletion via emailed link (302 to `/login?accountDeleted=true`).

### Shares (`/api/v1/shares/*`)

- `POST /api/v1/shares` — initiate a share. Body: `{ fileCount, expectedSize, expiryHours, maxUses|null }`. Returns `{ shareId, uploadId, partSize, partUrls[], expiresAt }`. Tier size, expiry, and active-share-count limits are enforced server-side.
- `POST /api/v1/shares/:id/complete` — finalize multipart. Body: `{ parts: [{ PartNumber, ETag }], objectSize }`. Flips status to `ACTIVE`.
- `GET /api/v1/shares` — list the caller's shares.
- `POST /api/v1/shares/:id/revoke` — mark `REVOKED` and delete the object.

### Public access (`/api/v1/public/*`)

- `GET /api/v1/public/shares/:id` — return metadata (status, fileCount, objectSize, expiresAt, remainingUses, maxUses). Does not consume a use.
- `POST /api/v1/public/shares/:id/download` — atomic consume-one-use + issue presigned GET URL + issue `grantToken` (30 min JWT).
- `POST /api/v1/public/shares/:id/download-url` — exchange a `grantToken` for a fresh presigned GET URL without consuming another use. Used by the recipient when the original URL expires mid-download.

### Subscriptions (`/api/v1/subscriptions/*`)

- `GET /api/v1/subscriptions/tier` — current tier and limits.
- `POST /api/v1/subscriptions/checkout` — create Stripe Checkout session (returns `{ sessionId, url }`).
- `POST /api/v1/subscriptions/portal` — create Stripe Customer Portal session (supports `?flow=cancel` to deep-link subscription cancellation).
- `POST /api/v1/subscriptions/webhook` — Stripe webhook receiver; raw body, signature verified.

### Operational

- `GET /` — welcome message.
- `GET /health` — liveness probe (uptime, timestamp).
- `GET /docs` — Swagger UI for the full OpenAPI document.
- `GET /openapi.json` — OpenAPI 3.1 document.

## 9. Data Model

The Prisma schema is split across one file per model under `Backend/prisma/schema/`. The generator emits the typed client to `Backend/generated/prisma/`.

- `User` (`user.prisma`) — `id` (uuid), `name`, `email` (unique), `password`, `emailVerified`, `image`, `role` (`USER` / `ADMIN`), `createdAt`, `updatedAt`. Relations: `sessions`, `accounts`, `subscription`, `shares`.
- `Session` (`session.prisma`) — Better Auth session.
- `Account` (`account.prisma`) — Better Auth account (provider credentials, OAuth).
- `Verification` (`verification.prisma`) — Better Auth email/reset tokens, also used for delete-account confirmations.
- `Subscription` (`subscription.prisma`) — `userId` (unique), `plan` (`FREE` / `PRO`), `status`, `stripeCustomerId`, `stripeSubscriptionId`, `periodEnd`, `createdAt`, `updatedAt`.
- `Share` (`share.prisma`) — `id` (22-char nanoid, primary key), `userId`, `objectKey` (`objects/{id}`), `uploadId` (nulled on completion), `status` (`DRAFT | UPLOADING | ACTIVE | EXPIRED | EXHAUSTED | REVOKED | FAILED | CLEANUP_PENDING | DELETED`), `objectSize` (BigInt ciphertext bytes), `fileCount`, `maxUses` (nullable = unlimited), `usedCount` (default 0), `expiresAt`, `createdAt`, `activatedAt`, `revokedAt`, `cleanedAt`. Indexes: `idx_share_owner_status` (owner, status, createdAt desc), `idx_share_expiry_sweep` (expiresAt).
- `ShareAccess` (`shareAccess.prisma`) — `id`, `shareId`, `outcome` (`AUTHORIZED | EXPIRED | EXHAUSTED | REVOKED | NOT_FOUND | RATE_LIMITED`), `createdAt`. Index `idx_access_share_time` (shareId, createdAt desc).
- Enums (`enum.prisma`) — `ShareStatus`, `AccessOutcome`.

The schema deliberately does not store filenames, MIME types, plaintext sizes, sender IPs, or recipient IPs.

## 10. Subscription Tiers

| Tier | Max share size | Max expiry | Max active shares | Price |
| --- | --- | --- | --- | --- |
| `FREE` | 250 MB | 12 hours | 3 | $0 |
| `PRO` | 2 GB | 7 days | 25 | $12/month |

(The `ULTRA` tier — 5 GB, 30 days, 75 shares, $29/month — is referenced in the public landing page JSON-LD but is not yet wired into the backend tier table or Stripe products. The implementation currently enforces only `FREE` and `PRO`.)

Downgrade policy: existing shares remain valid until their natural lifecycle ends; new shares must satisfy the new tier limits; if the active-share count already exceeds the new limit, creation is blocked until the user releases shares.

## 11. Environment Variables

### Client (`client/.env.example`)

```
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
API_PROXY_TARGET=http://localhost:3000
```

In production the shipped `.env` points `NEXT_PUBLIC_API_URL` at the deployed Vercel backend. `API_PROXY_TARGET` is only used by the `/api/:path*` rewrite; the client and the API can either share a domain (set the proxy) or live on different origins (set the public API URL).

### Backend (`Backend/.env.example`)

```
PORT=4000
NODE_ENV=development
APP_URL=http://localhost:3000
BCRYPT_SALT_ROUNDS=12

DATABASE_URL=postgresql://...

# S3-compatible storage (Cloudflare R2, Storj gateway, or any S3 API)
R2_ENDPOINT=https://<account>.r2.cloudflarestorage.com
R2_ACCOUNT_ID=<account-id>
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=obscura-objects

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_PRICE_ID=price_...

# SMTP (Gmail example)
SMTP_USER=<gmail-address>
SMTP_PASS=<app-password>
```

`Backend/src/config/index.ts` reads `process.env` and exposes a typed `config` object. Missing values cause runtime errors on first use; the config object is the single source of truth.

## 12. Local Development

### Prerequisites

- Node.js compatible with Next.js 16 and Express 5
- pnpm 12.x
- A PostgreSQL database (local Docker, Neon free tier, or any reachable instance)
- An S3-compatible bucket (Cloudflare R2, MinIO, or the Storj gateway)
- A Stripe account in test mode (only required for the billing flow)
- A Gmail account with an app password, or any SMTP relay

### Backend

```bash
cd Backend
cp .env.example .env       # fill in DATABASE_URL, R2_*, STRIPE_*, SMTP_*
npm install                # or pnpm install
npx prisma generate
npm run dev                # tsx watch src/server.ts, http://localhost:4000
```

`postinstall` runs `prisma generate`. `npm run build` runs `prisma generate && tsup` and emits ESM + CJS bundles into `dist/` for Vercel.

### Client

```bash
cd client
cp .env.example .env       # adjust NEXT_PUBLIC_API_URL if backend runs elsewhere
pnpm install
pnpm dev                   # http://localhost:3000
```

If the client and the API share an origin (production), set `API_PROXY_TARGET` to the backend origin and let the rewrite in `next.config.js` proxy `/api/*`. If they live on different origins (typical local dev), set `NEXT_PUBLIC_API_URL` directly and the axios client uses it as `baseURL`. CORS on the backend allowlists `http://localhost:3000` and `http://localhost:4000` plus `*.vercel.app` and the configured `APP_URL`.

## 13. Build and Deployment

### Backend

- `npm run build` runs `prisma generate && tsup` and produces `dist/api/index.js` and `dist/server.js` in both ESM and CJS formats, with a `createRequire` shim banner for CJS interop.
- `vercel.json` configures `@vercel/node` to serve `dist/api/index.js` and routes all paths to it. `vercel-build` reuses `npm run build`.
- The Express app supports both serverless (Vercel) and long-running (Render, Fly, a VM) deployments. `pg-boss` is best-effort under serverless cold starts; the runtime predicates (`status = 'ACTIVE' AND expiresAt > now()`) are what actually block access.

### Client

- `pnpm build` runs the standard Next.js production build.
- `pnpm start` serves the built app.
- The Vercel project uses `client/` as the project root and runs `pnpm install && pnpm build`.
- `next.config.js` enables AVIF + WebP image optimization, locks the `X-Powered-By` header off, sets `reactStrictMode: true`, and defines the `/api/:path*` rewrite.

## 14. Project Scripts

### `client/package.json`

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Start the Next.js dev server. |
| `pnpm build` | Production build. |
| `pnpm start` | Run the production build. |
| `pnpm lint` | ESLint with the flat config (Next + Prettier). |
| `pnpm format` | Prettier write across the repo. |

### `Backend/package.json`

| Script | Purpose |
| --- | --- |
| `npm run dev` | `tsx watch src/server.ts` — hot-reload dev server. |
| `npm run build` | `prisma generate && tsup` — produce bundles. |
| `npm run vercel-build` | Same as `build`, used by Vercel. |
| `npm start` | `node dist/server.js`. |
| `npm test` | Placeholder (no test suite yet). |

## 15. Documentation, Tooling, and Postman

- The OpenAPI document is generated from the Zod schemas in `Backend/src/lib/openapi*.ts` and `Backend/src/lib/better-auth-openapi.ts`. The Better Auth routes are re-declared by hand (the library does not expose its own Zod schemas).
- Swagger UI is served at `Backend/src/app.ts` route `/docs`; the raw spec is at `/openapi.json`.
- A complete Postman v2.1.0 collection covering health, auth, user, shares, public access, and subscriptions is provided at `Backend/obscura_postman_collection.json`.
- `Backend/skills-lock.json` pins the Prisma CLI skill versions used to scaffold the project.
- `client/AGENTS.md` and `client/CLAUDE.md` are framework-generated agent rule files; they are not project documentation and should be left untouched.
- `Obscura-Architecture-Design-Document.md` at the repo root is a stale design draft and should not be treated as a source of truth. The current API surface and data model are documented in this README.

## 16. Operational Notes

- Atomic usage consumption: `Backend/src/modules/access/access.service.ts` increments `usedCount` in a single `UPDATE ... RETURNING` statement with the predicates `status = 'ACTIVE'`, `expiresAt > NOW()`, and `(maxUses IS NULL OR usedCount < maxUses)`. PostgreSQL's row-level locking makes the "limit 1, two simultaneous requests" case structurally impossible. Zero rows returned ⇒ denied, and the handler then reads the share to produce a precise error.
- Stale multipart reaping: `Backend/src/jobs/cleanup.ts` runs every 10 minutes, marks expired `ACTIVE` shares `EXPIRED` and deletes their objects; it also marks `UPLOADING` shares older than 2 hours as `FAILED` and aborts the multipart uploads.
- Presigned URL TTLs: PUT URLs 1 hour, GET URLs 15 minutes. The recipient's `grantToken` (30 min JWT) lets the page re-mint a GET URL mid-download without consuming a second use.
- Background processing: pg-boss is in-process. It is best-effort under serverless cold starts. The runtime predicates are the source of truth, not the scheduler.
- Database URL is required at boot; the Prisma client uses the `pg` driver adapter and expects a standard PostgreSQL connection string with `sslmode=require` for hosted databases like Neon.

## 17. Security and Trust Boundaries

- The browser is the trust boundary. The server is the policy boundary. Storage is a private bucket of opaque blobs.
- Session cookies are issued by Better Auth with the host-only `HttpOnly` + `Secure` + `SameSite=None` attributes appropriate for cross-origin deployments. CORS on the backend allowlists the configured `APP_URL` plus `*.vercel.app` and dev origins, with `credentials: true`.
- `helmet` is enabled (CSP intentionally disabled at the API layer because there is no HTML to serve; the Next.js app sets its own CSP).
- Logging prohibitions: no plaintext file bytes, no CEK, no presigned URLs, no full share links, no recipient IP addresses. The access log records only the share id and outcome.
- Rate limiting: the architecture document calls for per-route limits on sign-in, sign-up, share creation, and public access. The implementation currently relies on the edge layer (Cloudflare WAF) and Better Auth's built-in protections; the application-level `express-rate-limit` middleware described in the design has not been wired in yet.
- Open redirect defense: `client/lib/redirect.js` rejects `redirectTo` values that do not start with `/`, start with `//` (protocol-relative), or start with `/\` (backslash smuggling).

## 18. License

All rights reserved.
