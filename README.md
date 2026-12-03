<div align="center">
  <h1>Obscura</h1>

  <p>A zero-knowledge oriented encrypted file sharing platform via secure configurable links. Built for people who care about their data privacy.</p>

  <a href="https://obscura-share.vercel.app">
    <img src="https://img.shields.io/badge/Visit_Live_Site_%E2%9E%A4-f2ae70?style=for-the-badge"/>
  </a>
</div>

<h2>Table of Contents</h2>

- [What It Does](#what-it-does)
- [Problem \& Impact](#problem--impact)
	- [What Problem Does the Project Solve?](#what-problem-does-the-project-solve)
	- [Who Benefits?](#who-benefits)
	- [What is the Potential Impact?](#what-is-the-potential-impact)
- [How to Use](#how-to-use)
- [Features](#features)
	- [1. Client-Side Zero-Knowledge Encryption](#1-client-side-zero-knowledge-encryption)
	- [2. Streaming Decryption in a Web Worker](#2-streaming-decryption-in-a-web-worker)
	- [3. Direct-to-Storage Multipart Uploads](#3-direct-to-storage-multipart-uploads)
	- [4. Link Expiry, Download Caps \& Revocation](#4-link-expiry-download-caps--revocation)
	- [5. Subscription Tiers \& Stripe Billing](#5-subscription-tiers--stripe-billing)
	- [6. Dashboard \& Interactive API Docs](#6-dashboard--interactive-api-docs)
- [Architecture](#architecture)
	- [1. System Overview](#1-system-overview)
	- [2. Zero-Knowledge Upload \& Download Data Flow](#2-zero-knowledge-upload--download-data-flow)
		- [2a. Upload Flow (Sender)](#2a-upload-flow-sender)
		- [2b. Download Flow (Recipient — No Account Required)](#2b-download-flow-recipient--no-account-required)
	- [3. Binary Container Format (`OBSC` v2)](#3-binary-container-format-obsc-v2)
	- [4. Database Schema (ER Diagram)](#4-database-schema-er-diagram)
	- [5. Share Lifecycle State Machine](#5-share-lifecycle-state-machine)
- [API Surface](#api-surface)
- [Accounts \& Access Control](#accounts--access-control)
- [Security Model](#security-model)
- [Tech Stack](#tech-stack)
- [Requirements](#requirements)
	- [Environment Variables](#environment-variables)
- [Local Setup](#local-setup)
- [Deployment](#deployment)
- [Testing \& Linting](#testing--linting)
- [Known Limitations](#known-limitations)
- [Team](#team)
- [Licence](#licence)


## What It Does

Obscura lets you send files without trusting the server or storage provider with your data.

When you upload files, your browser packs them into a single archive, generates a random 256-bit encryption key, and encrypts everything locally before a single byte leaves your device. The encrypted payload goes straight to S3-compatible object storage, and the decryption key is placed in the URL fragment (`/s/{shareId}#<key>`). Because browsers never send the `#fragment` part of a URL to a server, Obscura's backend never sees your files, your filenames, or your decryption key.

Anyone with the link can decrypt and download the files in their browser—no account required. Meanwhile, registered senders can set expiration times, cap the number of downloads, and revoke active links from their dashboard at any time.


## Problem & Impact

### What Problem Does the Project Solve?
Most cloud file-sharing tools encrypt files *in transit* and *at rest*, yet still hold the encryption keys on their own servers. That means a server breach, misconfigured permission, or third-party data request can expose both your files and their filenames. On the other hand, encrypting archives manually with GPG or password-protected ZIPs requires extra tools and key-exchange steps that non-technical recipients struggle with.

### Who Benefits?
- **Privacy-Conscious Teams & Individuals:** Anyone sharing sensitive documents, credentials, or media who wants the server to hold only unreadable ciphertext.
- **External Recipients:** Clients, reviewers, or collaborators who need to open and download encrypted files in a normal browser without installing software or signing up.
- **Controlled Distribution Workflows:** Senders who need self-destructing links with strict time windows, download limits, and instant revocation.

### What is the Potential Impact?
- **Zero-Knowledge Without the Friction:** Combines `XChaCha20-Poly1305` authenticated stream encryption with drag-and-drop uploads and one-click browser decryption.
- **Automatic Data Minimization:** Expired, exhausted, and revoked shares are purged from object storage so encrypted blobs do not sit around indefinitely.


## How to Use

> **An account is required to create and manage shares.** Opening a share link (`/s/{shareId}#<key>`) to decrypt and download files is public and needs no account.

1. **Create an Account & Verify Email (`/signup`, `/verify-email`, `/login`):**
   - Sign up with your name, email, and a strong password (at least 8 characters with uppercase, lowercase, a digit, and a special character).
   - Click the verification link sent to your inbox, then sign in at `/login`.

2. **Check Your Overview (`/dashboard`):**
   - See your active plan (`FREE` or `PRO`), how many active shares you have against your quota, total stored ciphertext volume, total downloads, and your five most recent shares.

3. **Create an Encrypted Share (`/dashboard/share`):**
   - Drag and drop one or more files (checked client-side against your plan's size limit).
   - Pick an expiration window (hours and minutes) and choose **Unlimited** or **Limited** (`1–9999`) downloads.
   - Start the upload: your browser zips the files, encrypts them in 1 MiB chunks, uploads 16 MiB parts straight to object storage, and gives you the final `/s/{shareId}#<key>` link.
   - Copy the link, share it via your device's native share sheet, or download a `.txt` summary before leaving the page.

4. **Manage Active Links (`/dashboard/shared`):**
   - Filter your shares by status (`ALL`, `ACTIVE`, `UPLOADING`, `EXPIRED`, `EXHAUSTED`, `REVOKED`, `FAILED`) and revoke any active link immediately.

5. **Download as a Recipient (`/s/{shareId}#<key>`):**
   - Open the link in a modern browser. The page checks that the `#key` fragment is present, loads the share metadata, and unlocks the **Decrypt** button.
   - A background Web Worker streams the ciphertext from object storage, decrypts it locally, unpacks the files, and lets you save them individually or all at once.

6. **Account & Billing Settings (`/dashboard/settings`):**
   - Update your display name, email, or password, permanently delete your account (including all shares and stored objects), or upgrade and manage a **Pro** subscription through Stripe.


## Features

### 1. Client-Side Zero-Knowledge Encryption
- **Random 256-bit Keys:** Every share gets a fresh 32-byte Content Encryption Key (CEK) generated in the browser via `libsodium` (`crypto_secretbox_keygen`). It is encoded as URL-safe Base64 and placed in the URL `#fragment`, so it is never sent in HTTP requests.
- **Hidden Filenames:** Before encryption, selected files are packed into an uncompressed (`store` mode) ZIP using `fflate`. Original filenames and folder structures stay inside the encrypted payload—the server only ever sees `fileCount` and total ciphertext size.
- **Authenticated Stream Cipher:** The ZIP stream is split into 1 MiB chunks and encrypted with `XChaCha20-Poly1305` (`secretstream`), adding a 17-byte authentication tag to every chunk so any tampering is detected immediately during decryption.

### 2. Streaming Decryption in a Web Worker
- **Off-Thread Processing:** Recipient decryption runs inside a dedicated module Web Worker so the page stays responsive.
- **Header Validation & Unpacking:** The worker reads the `OBSC` container header from the download stream, verifies the format version, decrypts each chunk, and unpacks the ZIP via `fflate`. If a legacy/unwrapped single file is encountered, it falls back to magic-byte detection (`PDF`, `PNG`, `JPEG`, `GIF`, `WEBP`, `ZIP`, `7z`, `MP4`, `MP3`, `WebM`, `WAV`, `JSON`).

### 3. Direct-to-Storage Multipart Uploads
- **No Server Bottleneck for File Bytes:** Your browser asks the backend for an upload slot (`POST /api/v1/shares`), receives 1-hour presigned upload URLs for 16 MiB parts, and uploads ciphertext directly to S3-compatible object storage with automatic retries (up to 3 attempts with exponential backoff).
- **Verified Activation:** Once all parts finish, the backend finalizes the multipart upload, verifies the object exists in storage via `HeadObject`, recalculates the expiration timestamp from the moment the upload completed, and marks the share `ACTIVE`.

### 4. Link Expiry, Download Caps & Revocation
- **Atomic Download Counting:** Every download request increments `usedCount` in a single atomic SQL update. When `usedCount` reaches `maxUses`, the share immediately flips to `EXHAUSTED` and records `exhaustedAt`.
- **Resumable Download Grants:** A download request returns a 15-minute presigned download URL plus a 30-minute `grantToken` JWT, allowing an interrupted download to request a fresh storage URL without burning another use.
- **Instant Kill Switch & Scheduled Purge:** Revoking a share aborts any in-progress multipart upload and deletes the stored object right away. On a persistent Node server, a `pg-boss` background job runs every 10 minutes to clean up expired shares and fail abandoned uploads older than 2 hours.

### 5. Subscription Tiers & Stripe Billing
Server-side quotas are defined in `Backend/src/lib/tiers.ts`:

| Plan | Max Share Size | Max Expiry | Max Active Shares | Price |
|---|---|---|---|---|
| **FREE** | `250 MB` | `12 hours` | `3` | `$0` |
| **PRO** | `2 GB` | `7 days` (`168 hours`) | `25` | `$12 / mo` |

- Supports Stripe Checkout for upgrades, the Stripe Billing Portal, in-app auto-renewal toggling, and webhook syncing for subscription creation, updates, and cancellations.
- *Note:* The landing page pricing table also displays an **Ultra** tier (`5 GB`, `30 days`, `75 active`, `$29/mo`) marked *Coming Soon*—it is not yet wired into backend limits or Stripe.

### 6. Dashboard & Interactive API Docs
- **Auth Experience:** The sign-in and sign-up pages include an interactive 3D WebGL globe (`cobe`) highlighting global encrypted transfer arcs.
- **OpenAPI 3.1.0 & Swagger UI:** The backend generates an OpenAPI specification from Zod schemas and serves interactive documentation at `GET /docs` (and raw JSON at `GET /openapi.json`).


## Architecture

### 1. System Overview

```mermaid
graph TD
    subgraph Client["Frontend (Next.js 16 · React 19 · Tailwind v4)"]
        UI["App Router Pages & Guards\n/ · /login · /signup · /dashboard/* · /s/[shareId]"]
        Crypto["Client Crypto & Web Worker\nlibsodium (XChaCha20-Poly1305) · fflate ZIP"]
        Proxy["Next.js Proxy (proxy.js + rewrites)\nSession check · /api/* -> Backend"]
    end

    subgraph Backend["Backend (Express 5 · TypeScript · tsup)"]
        Auth["Better Auth (/api/auth/*)\nEmail/Password · Bearer · Sessions"]
        Modules["REST Modules (/api/v1/*)\nUser · Shares · Public Access · Subscriptions"]
        Jobs["pg-boss Worker (Node server only)\nexpire-shares-job (every 10 min)"]
    end

    subgraph Infra["Database, Object Storage & External APIs"]
        DB[("PostgreSQL (Prisma 7)\nUsers · Shares · Access Logs · Billing")]
        S3[("S3-Compatible Object Storage\nobjects/{shareId} ciphertext only")]
        Stripe["Stripe API\nCheckout · Portal · Webhooks"]
        SMTP["Gmail SMTP (Nodemailer)\nVerification & Password Reset"]
    end

    UI --> Crypto
    UI -->|"HTTPS /api/*"| Proxy
    Crypto <-->|"Direct Presigned PUT / GET\n(ciphertext only, no keys)"| S3

    Proxy --> Auth
    Proxy --> Modules

    Auth --> DB
    Auth --> SMTP
    Modules --> DB
    Modules --> S3
    Modules --> Stripe
    Jobs --> DB
    Jobs --> S3
```

### 2. Zero-Knowledge Upload & Download Data Flow

#### 2a. Upload Flow (Sender)

```mermaid
sequenceDiagram
    participant S as Sender Browser
    participant API as Express Backend
    participant DB as PostgreSQL
    participant S3 as S3-Compatible Storage

    S->>S: Generate 32-byte CEK (crypto_secretbox_keygen)
    S->>S: Bundle files into ZIP (fflate, store mode)
    S->>S: Encrypt 1 MiB chunks (XChaCha20-Poly1305)<br/>Prepend 32B OBSC v2 header & slice into 16 MiB parts

    S->>API: POST /api/v1/shares (fileCount, expectedSize, expiryHours, maxUses)
    API->>DB: Verify tier limits & insert Share (status = UPLOADING)
    API->>S3: CreateMultipartUpload + GetPresignedPartUrls (1h TTL)
    API-->>S: { shareId, partUrls[] }

    loop Each 16 MiB ciphertext part
        S->>S3: PUT presigned partUrl (ciphertext blob)
        S3-->>S: ETag
    end

    S->>API: POST /api/v1/shares/:id/complete (parts[], objectSize)
    API->>S3: CompleteMultipartUpload + HeadObject verify
    API->>DB: Set status = ACTIVE, activatedAt, fresh expiresAt
    S->>S: Build link: /s/{shareId}#<base64url(CEK)>
```

#### 2b. Download Flow (Recipient — No Account Required)

```mermaid
sequenceDiagram
    participant R as Recipient Browser
    participant W as Web Worker
    participant API as Express Backend
    participant DB as PostgreSQL
    participant S3 as S3-Compatible Storage

    Note over R: Opens /s/{shareId}#<CEK><br/>URL #fragment never leaves the browser
    R->>API: GET /api/v1/public/shares/:id
    API-->>R: { status, fileCount, objectSize, expiresAt, remainingUses }

    R->>API: POST /api/v1/public/shares/:id/download
    API->>DB: Atomic usedCount + 1 & log ShareAccess (AUTHORIZED)
    API->>S3: Presign GetObject (15m TTL)
    API-->>R: { downloadUrl, grantToken (30m JWT) }

    R->>W: Transfer decoded CEK & downloadUrl
    W->>S3: GET downloadUrl (ReadableStream)
    W->>W: Validate 32B OBSC header & init secretstream_pull
    W->>W: Decrypt 1 MiB + 17 B chunks & stream via fflate.Unzip
    W-->>R: Stream decrypted file chunks -> Assemble Blob -> Save to disk
```

### 3. Binary Container Format (`OBSC` v2)

Every encrypted object starts with a 32-byte header followed by authenticated ciphertext chunks:

| Offset | Length | Field | Value / Description |
|---|---|---|---|
| `0` | `4 B` | `MAGIC` | `0x4f 0x42 0x53 0x43` (`"OBSC"`) |
| `4` | `1 B` | `version` | `0x02` (downloader also accepts `0x01`) |
| `5` | `1 B` | `flags` | `0x01` (`FLAGS.WRAPPED` — payload is an `fflate` ZIP) |
| `6` | `1 B` | `chunkSizeLog2` | `20` (`PLAINTEXT_CHUNK_SIZE = 1 MiB`) |
| `7` | `1 B` | `reserved` | `0x00` |
| `8` | `24 B` | `secretstreamHeader` | `libsodium` `crypto_secretstream_xchacha20poly1305` header |
| `32` | `N × (≤ 1 MiB + 17 B)` | `ciphertextChunks` | Authenticated chunks (`TAG_MESSAGE`, ending with `TAG_FINAL`) |

### 4. Database Schema (ER Diagram)

Defined across `Backend/prisma/schema/*.prisma`:

```mermaid
erDiagram
    User {
        string id PK
        string name
        string email UK
        string password
        boolean emailVerified
        string image
        string role
        datetime createdAt
        datetime updatedAt
    }

    Session {
        string id PK
        datetime expiresAt
        string token UK
        string ipAddress
        string userAgent
        string userId FK
        datetime createdAt
        datetime updatedAt
    }

    Account {
        string id PK
        string accountId
        string providerId
        string userId FK
        string accessToken
        string refreshToken
        string idToken
        datetime accessTokenExpiresAt
        datetime refreshTokenExpiresAt
        string scope
        string password
        datetime expiresAt
        datetime createdAt
        datetime updatedAt
    }

    Verification {
        string id PK
        string identifier
        string value
        datetime expiresAt
        datetime createdAt
        datetime updatedAt
    }

    Subscription {
        string id PK
        string userId FK "UK"
        string plan "FREE | PRO"
        string status "active | canceling | canceled"
        string stripeCustomerId
        string stripeSubscriptionId
        datetime periodEnd
        datetime createdAt
        datetime updatedAt
    }

    Share {
        string id PK "22-char nanoid"
        string userId FK
        string objectKey "objects/{id}"
        string uploadId
        ShareStatus status
        bigint objectSize
        int fileCount
        int maxUses
        int usedCount
        datetime expiresAt
        datetime activatedAt
        datetime exhaustedAt
        datetime revokedAt
        datetime cleanedAt
        datetime createdAt
    }

    ShareAccess {
        string id PK
        string shareId FK
        AccessOutcome outcome
        datetime createdAt
    }

    User ||--o{ Session : "has"
    User ||--o{ Account : "has"
    User ||--o| Subscription : "has one"
    User ||--o{ Share : "owns"
    Share ||--o{ ShareAccess : "logs"
```

> **Enums:** `ShareStatus` = `DRAFT` · `UPLOADING` · `ACTIVE` · `EXPIRED` · `EXHAUSTED` · `REVOKED` · `FAILED` · `CLEANUP_PENDING` · `DELETED`. `AccessOutcome` = `AUTHORIZED` · `EXPIRED` · `EXHAUSTED` · `REVOKED` · `NOT_FOUND` · `RATE_LIMITED`.

### 5. Share Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> UPLOADING : Share created (POST /api/v1/shares)
    UPLOADING --> ACTIVE : Upload completed (POST /shares/:id/complete)
    UPLOADING --> FAILED : Stale > 2h (pg-boss cleanup)
    UPLOADING --> REVOKED : Owner cancels (POST /shares/:id/revoke)

    ACTIVE --> EXPIRED : Time limit reached (lazy sweep or pg-boss)
    ACTIVE --> EXHAUSTED : Max downloads reached (usedCount >= maxUses)
    ACTIVE --> REVOKED : Owner revokes link (POST /shares/:id/revoke)

    EXPIRED --> [*]
    EXHAUSTED --> [*]
    REVOKED --> [*]
    FAILED --> [*]
```


## API Surface

All backend routes are served by Express and documented at `/docs`. Authenticated routes accept either a Better Auth session cookie or an `Authorization: Bearer <token>` header.

| Group | Method & Path | Auth | Purpose |
|---|---|---|---|
| **Health & Docs** | `GET /`, `GET /health` | Public | Service status and uptime check |
| | `GET /docs`, `GET /openapi.json` | Public | Swagger UI and OpenAPI `3.1.0` JSON spec |
| **Authentication** | `ALL /api/auth/*` | Public / Session | Better Auth endpoints (sign-up, sign-in, sign-out, verify email, reset password, change email, session) |
| **User** | `GET /api/v1/user/me` | Session / Bearer | Get current user profile and subscription |
| | `PATCH /api/v1/user/me` | Session / Bearer | Update display name |
| | `DELETE /api/v1/user/me` | Session / Bearer | Verify password, delete stored objects, and delete account |
| | `GET /api/v1/user/delete-confirm` | Token query | Confirm token-based account deletion |
| **Shares** | `POST /api/v1/shares` | Session / Bearer | Check tier limits and start S3 multipart upload |
| | `POST /api/v1/shares/:id/complete` | Session / Bearer | Finalize multipart upload and activate share |
| | `GET /api/v1/shares` | Session / Bearer | List owner's shares (sweeps expired/exhausted links) |
| | `POST /api/v1/shares/:id/revoke` | Session / Bearer | Revoke share, abort upload if pending, and delete stored object |
| **Public Access** | `GET /api/v1/public/shares/:id` | Public | Read share metadata (`fileCount`, `objectSize`, `expiresAt`, `remainingUses`) |
| | `POST /api/v1/public/shares/:id/download` | Public | Atomically consume 1 download, log access, return presigned URL + `grantToken` |
| | `POST /api/v1/public/shares/:id/download-url` | `grantToken` JWT | Issue a fresh 15-minute presigned download URL for an active grant |
| **Subscriptions** | `GET /api/v1/subscriptions/tier` | Session / Bearer | Get current plan, renewal state, and tier limits |
| | `POST /api/v1/subscriptions/checkout` | Session / Bearer | Create a Stripe Checkout session for Pro |
| | `POST /api/v1/subscriptions/portal` | Session / Bearer | Open the Stripe Billing Portal |
| | `POST /api/v1/subscriptions/cancel` | Session / Bearer | Toggle `cancel_at_period_end` on the active subscription |
| | `POST /api/v1/subscriptions/webhook` | Stripe | Sync Stripe subscription lifecycle events |


## Accounts & Access Control

- **Authentication:** Managed by Better Auth (`emailAndPassword` with email verification required, 12-hour sessions, and `bearer()` token support). Verification and password-reset emails are sent via Gmail SMTP.
- **Frontend Route Rules:** Enforced on the server by `client/proxy.js` and on the client by `AuthGuard` / `GuestGuard`:
  - **Public:** `/`, `/s/[shareId]`, `/verify-email`, `/reset-password/[token]`.
  - **Guest-only:** `/login`, `/signup`, `/reset-password` (signed-in users redirect to `/dashboard`, or `/verify-email` if unverified).
  - **Protected:** `/dashboard` and all sub-routes (`/dashboard/share`, `/dashboard/shared`, `/dashboard/settings`). Unauthenticated visitors redirect to `/login?redirectTo=...`.
- **Ownership:** Every share and profile endpoint scopes database queries to the authenticated user's ID, so users can only view or revoke their own shares.


## Security Model

- **Zero-Knowledge Links:** Encryption and ZIP bundling run entirely in the browser. The 256-bit CEK lives only in the URL `#fragment`, which browsers never transmit to the server.
- **Short-Lived Storage Access:** Presigned upload URLs expire after 1 hour, presigned download URLs expire after 15 minutes, and download-resume `grantToken` JWTs expire after 30 minutes.
- **HTTP & Cookie Protections:** Express enables `helmet` (`contentSecurityPolicy: false`), `cookie-parser`, and `sameSite: "none"` / `secure: true` session cookies. Next.js disables the `X-Powered-By` header.
- **Known Security Caveats in Current Code:**
  - **Stripe Webhook Body Parsing:** `express.json()` is registered globally before the subscription router, so `express.raw()` on `/webhook` receives an already-parsed body; `subscription.controller.ts` falls back to accepting unverified `req.body` payloads when signature verification fails.
  - **Permissive CORS Callback:** The `cors` origin handler in `Backend/src/app.ts` returns `callback(null, origin)` even for origins outside `allowedOrigins`.
  - **Validation Error Status:** `validateRequest.ts` throws a plain `Error` without a status code, so invalid payloads return `500` instead of `400`.
  - **JWT Fallback & Rate Limiting:** `JWT_SECRET` in `access.service.ts` falls back to a hardcoded string if unset, and no HTTP rate-limiting middleware is currently configured.


## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js `16.4.5` (App Router), React `19.3.0`, Tailwind CSS v4, SWR `2.5.1`, Axios `1.21.1`, React Hook Form, Lucide Icons, Sonner, `cobe` |
| **Client Cryptography** | `libsodium-wrappers-sumo` `0.8.4` (`XChaCha20-Poly1305` `secretstream`), `fflate` `0.8.3`, Web Workers |
| **Backend** | Express `5.2.1`, TypeScript, `tsup` bundler, Zod `4.6.6`, `@asteasolutions/zod-to-openapi`, Swagger UI |
| **Database & Queue** | PostgreSQL, Prisma `7.10.1` (`@prisma/adapter-pg`), `pg-boss` `12.35.0` |
| **Object Storage** | S3-Compatible Object Storage via `@aws-sdk/client-s3` & `@aws-sdk/s3-request-presigner` |
| **Auth, Billing & Email** | Better Auth `1.7.7`, Stripe `22.6.2`, Nodemailer `10.1.4` |


## Requirements

- **Node.js:** `>= 20`
- **Package Manager:** `pnpm` (`pnpm@12.23.0` configured in `client/package.json`)
- **Database:** PostgreSQL
- **Object Storage:** S3-compatible object storage bucket with CORS allowing browser `PUT` and `GET` requests from your frontend origin (and exposing the `ETag` header)
- **External Services:** Stripe account (for Pro billing) and Gmail SMTP credentials (for verification and password-reset emails)
- **Browser:** Modern browser with `WebAssembly`, module `Web Workers`, `ReadableStream`, `crypto.randomUUID()`, `Blob`, and `URL.createObjectURL`

### Environment Variables

**Backend (`Backend/.env`):**

| Variable | Purpose |
|---|---|
| `PORT` | Express server port (default `4000`) |
| `NODE_ENV` | `development` or `production` |
| `APP_URL` | Frontend origin (e.g. `http://localhost:3000`) |
| `DATABASE_URL` | PostgreSQL connection string |
| `BCRYPT_SALT_ROUNDS` | Salt rounds (default `12`) |
| `R2_ENDPOINT` / `R2_REGION` / `R2_ACCOUNT_ID` | S3-compatible endpoint URL, region, and account/endpoint identifier |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | S3-compatible object storage credentials |
| `R2_BUCKET` | Bucket name (default `obscura-objects`) |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_PRO_PRICE_ID` | Stripe API key, webhook signing secret, and Pro price ID |
| `SMTP_USER` / `SMTP_PASS` | Gmail SMTP credentials for auth emails |
| `BETTER_AUTH_URL` | Public auth base URL (defaults to `http://localhost:4000`) |
| `JWT_SECRET` | Secret for signing download-resume `grantToken` JWTs |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Optional override for seeded admin account on Node startup |

**Client (`client/.env.local`):**

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL used by `proxy.js` and SSR (`http://localhost:4000` locally) |
| `NEXT_PUBLIC_APP_URL` | Public frontend URL (`http://localhost:3000` locally) |
| `API_PROXY_TARGET` | Destination for Next.js `/api/:path*` rewrites (`http://localhost:4000` locally) |


## Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Atia-Farha/Obscura.git
   cd Obscura
   ```

2. **Start the Backend:**
   ```bash
   cd Backend
   pnpm install
   cp .env.example .env
   # Update .env with your PostgreSQL, S3-compatible storage, Stripe, SMTP, BETTER_AUTH_URL, and JWT_SECRET values
   npx prisma generate
   npx prisma migrate deploy
   pnpm dev
   ```
   The API runs on **http://localhost:4000**, with Swagger docs at **http://localhost:4000/docs**.

3. **Start the Client (in a second terminal):**
   ```bash
   cd client
   pnpm install
   cp .env.example .env.local
   # Set NEXT_PUBLIC_API_URL=http://localhost:4000, API_PROXY_TARGET=http://localhost:4000, NEXT_PUBLIC_APP_URL=http://localhost:3000
   pnpm dev
   ```
   Open **http://localhost:3000**.


## Deployment

- **Backend (Vercel Serverless or Node Server):**
  - `pnpm run build` (or `vercel-build`) generates the Prisma client and bundles both `src/server.ts` and `api/index.ts` into `dist/` with `tsup`.
  - `Backend/vercel.json` routes all requests (`/(.*)`) to `dist/api/index.js`.
  - *Note:* `api/index.ts` exports the Express app without starting `pg-boss` (`initJobs()`) or `seedAll()`. Scheduled 10-minute cleanup jobs only run when deployed as a persistent Node server (`pnpm start`).
- **Frontend (Next.js / Vercel):**
  - Build with `pnpm build` and run with `pnpm start`, or deploy `client/` to Vercel with `API_PROXY_TARGET`, `NEXT_PUBLIC_API_URL`, and `NEXT_PUBLIC_APP_URL` pointing to your deployed URLs.


## Testing & Linting

No automated unit or integration test suite is currently configured in either workspace:

- **Backend:** `pnpm test` in `Backend/` exits with `"Error: no test specified"`.
- **Client:** Run ESLint with:
  ```bash
  cd client
  pnpm lint
  ```


## Known Limitations

- **50-Part Upload Cap:** Share creation returns presigned URLs for at most 50 parts (`50 × 16 MiB = 800 MiB`), and there is no endpoint to request presigned URLs for parts beyond part 50.
- **Serverless Cleanup:** On Vercel serverless deployments, `pg-boss` does not run, so expiry relies on lazy checks when shares are listed or accessed, and `setTimeout`-based object deletion on exhausted shares will not survive function termination.
- **Incomplete or Mismatched Flows:**
  - `resumeDownloadService` does not re-check whether a share was revoked or expired after the initial `grantToken` was issued.
  - `Backend/src/utils/seed.ts` hashes seeded passwords with `bcrypt` on `User.password` rather than Better Auth's `scrypt` hash on `Account.password`.
  - `better-auth-openapi.ts` documents Google OAuth routes that are not enabled in `Backend/src/lib/auth.ts`.


## Team

Built by the Obscura team:
- [Mahir Ashhab](https://github.com/MAshhabDev)
- [Atia Farha](https://github.com/Atia-Farha)
- [Hamim Sardar](https://github.com/hamimsardardev)
- [Mohammad Nazmul](https://github.com/nazmull139)

## Licence

Copyright (c) Obscura team. All rights reserved. See [LICENSE](LICENSE) for details.
