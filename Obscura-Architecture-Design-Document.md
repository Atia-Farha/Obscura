# Obscura — Architecture Design Document (ADD)

**Project:** Obscura — Zero-Knowledge-Oriented Encrypted File Sharing via Secure Temporary Links

---

## Table of Contents

1. [Purpose and Scope](#1-purpose-and-scope)
2. [Architectural Goals and Principles](#2-architectural-goals-and-principles)
3. [Architecture at a Glance](#3-architecture-at-a-glance)
4. [Technology Decisions](#4-technology-decisions)
5. [Deployment Architecture](#5-deployment-architecture)
6. [Security Architecture and Trust Boundaries](#6-security-architecture-and-trust-boundaries)
7. [Cryptographic Architecture](#7-cryptographic-architecture-the-core-of-the-system)
8. [Client Architecture](#8-client-architecture-nextjs)
9. [Backend Architecture](#9-backend-architecture-express)
10. [Data Architecture](#10-data-architecture-postgresql--prisma)
11. [Storage Architecture](#11-storage-architecture-cloudflare-r2)
12. [API Specification](#12-api-specification)
13. [End-to-End Flows](#13-end-to-end-flows)
14. [Background Processing and Data Lifecycle](#14-background-processing-and-data-lifecycle)
15. [Subscription and Billing Architecture](#15-subscription-and-billing-architecture)
16. [Email Architecture](#16-email-architecture)
17. [Abuse Prevention and Rate Limiting](#17-abuse-prevention-and-rate-limiting)
18. [Observability](#18-observability)
19. [Error Handling and Recovery](#19-error-handling-and-recovery)
20. [Performance and Memory Budget](#20-performance-and-memory-budget)
21. [Repository Structure and Tooling](#21-repository-structure-and-tooling)
22. [Implementation Roadmap](#22-implementation-roadmap)
23. [Architecture Decision Records](#23-architecture-decision-records-adrs)
24. [Risks and Mitigations](#24-risks-and-mitigations)
25. [Requirements Traceability](#25-requirements-traceability)
26. [Appendices](#26-appendices)

---

## 1. Purpose and Scope

### 1.1 Purpose

This document defines **how Obscura is built**. The BRD defines *why*, the SRS defines *what*, and this ADD defines *how* — concretely enough that a single developer can implement the system without making further architectural decisions.

Every open question left in the SRS is **closed here**, in particular:

| SRS Open Item | Resolved In |
|---|---|
| SC-06 / §28.3 — cryptographic key-delivery mechanism | [§7.3](#73-key-delivery-the-url-fragment) |
| §28.3 — password protection model | [§7.5](#75-password-protection-model) |
| §10 — chunk-based processing design | [§7.4](#74-content-encryption-format) and [§8.4](#84-the-processing-pipeline) |
| §13.12 — how original files reach disk | [§8.6](#86-download-and-extraction-strategy) |
| §23 — API endpoint design | [§12](#12-api-specification) |
| §55–56 — atomic access counting | [§10.5](#105-atomic-operations) |

### 1.2 Scope

In scope: the complete initial system (MVP through Phase 10 of the SRS).
Out of scope: everything listed in SRS §4 (teams, API platform, native apps, custom domains, sync, collaboration).

### 1.3 Audience

Implementing developer(s), reviewers, and operators.

### 1.4 The "Least Code" Mandate

The client asked for the *least code and least manual work possible* while remaining a genuine zero-knowledge system. This is a hard architectural constraint, not a preference. It is enforced through three rules applied to every decision in this document:

1. **Buy the boring parts.** Authentication, billing, email, storage, edge security, and background jobs are delegated to managed services and mature libraries. Zero custom implementations.
2. **Write code only where the product is differentiated.** That is exactly one place: the **client-side crypto/ZIP/stream pipeline**. Everything else is plumbing.
3. **One of everything.** One repository, one API service, one database, one bucket, one background-job system, one deployment per tier. No microservices, no queues beyond pg-boss, no caches until measured need.

---

## 2. Architectural Goals and Principles

### 2.1 Quality Attribute Priorities

Ordered. When two conflict, the higher one wins.

| # | Attribute | Meaning in Obscura |
|---|---|---|
| 1 | **Confidentiality** | The server can never derive plaintext or the content key from data it holds. |
| 2 | **Integrity** | Tampered ciphertext is detected before any byte is shown to the user. |
| 3 | **Correctness of access control** | Expiry, usage limits, revocation, and ownership are enforced server-side, atomically. |
| 4 | **Simplicity / low maintenance** | A single developer can hold the whole system in their head. |
| 5 | **Bounded resource use** | Browser memory, R2 storage, and backend RAM stay bounded regardless of file size. |
| 6 | **Usability** | Crypto is invisible. Recipient flow is: open link → maybe password → download. |
| 7 | **Cost** | Free-tier-friendly infrastructure; zero egress cost via R2. |

### 2.2 Guiding Principles

- **P1 — The server is untrusted for content.** It holds ciphertext and metadata only.
- **P2 — The browser is the crypto boundary.** ZIP, encrypt, decrypt, and extract all happen client-side.
- **P3 — Large bytes never touch the API.** Browser ↔ R2 directly, always, via presigned URLs.
- **P4 — The frontend is never authoritative.** Every limit is re-validated server-side with Zod.
- **P5 — Streaming by default.** No operation may require memory proportional to file size.
- **P6 — Metadata minimalism.** If the server does not need a field to operate, it is not stored. Filenames are *not* stored server-side.
- **P7 — One source of truth per concept.** Tier limits, crypto constants, and DTO shapes live in one shared package used by both client and server.
- **P8 — Fail closed.** Any ambiguity in authorization, integrity, or lifecycle resolves to "denied".

---

## 3. Architecture at a Glance

### 3.1 System Context

```mermaid
flowchart TB
    Sender["Sender<br/>authenticated user"]
    Recipient["Recipient<br/>no account"]

    subgraph Obscura["Obscura Platform"]
        Web["Next.js Web App<br/>crypto happens here"]
        API["Express API<br/>metadata + authorization"]
        DB[("PostgreSQL<br/>metadata only")]
        R2[("Cloudflare R2<br/>encrypted objects")]
    end

    Stripe["Stripe<br/>billing"]
    Brevo["Brevo<br/>transactional email"]
    CF["Cloudflare Edge<br/>DNS, TLS, WAF"]

    Sender --> CF --> Web
    Recipient --> CF --> Web
    Web -->|"JSON over HTTPS"| API
    Web -->|"encrypted bytes, presigned"| R2
    API --> DB
    API -->|"presign, head, delete"| R2
    API <--> Stripe
    API --> Brevo
```

### 3.2 Container View

```mermaid
flowchart TB
    subgraph Browser["Browser — TRUSTED (plaintext lives only here)"]
        UI["React UI<br/>Next.js App Router"]
        SW["Service Worker<br/>streaming downloads"]
        Worker["Web Worker<br/>ZIP + crypto pipeline"]
        Sodium["libsodium.js<br/>XChaCha20-Poly1305, Argon2id"]
        Fflate["fflate<br/>ZIP stream in/out"]
        Worker --> Sodium
        Worker --> Fflate
        UI <-->|postMessage| Worker
        UI <-->|postMessage| SW
    end

    subgraph Server["Server — UNTRUSTED for content"]
        Routes["Express routes<br/>+ Zod validation"]
        Auth["Better Auth<br/>sessions, email, Stripe plugin"]
        Svc["Service layer<br/>share, storage, subscription"]
        Jobs["pg-boss workers<br/>expire + cleanup"]
        Prisma["Prisma Client"]
        Routes --> Svc --> Prisma
        Routes --> Auth --> Prisma
        Jobs --> Prisma
        Svc --> S3SDK["AWS S3 SDK<br/>R2 presigning"]
        Jobs --> S3SDK
    end

    DB[("PostgreSQL")]
    R2[("Cloudflare R2")]

    UI -->|"cross-origin REST + cookie session"| Routes
    Worker -->|"PUT parts, presigned"| R2
    SW -->|"GET object, presigned"| R2
    Prisma --> DB
    S3SDK --> R2
```

### 3.3 The One-Sentence Architecture

> The browser zips and encrypts with a key that never leaves it, uploads ciphertext straight to R2 in parts, and the Express API only ever sees metadata and decides *who may fetch which opaque blob, when, and how many times*.

---

## 4. Technology Decisions

### 4.1 Confirmed Stack

| Layer | Choice | Why this, for least work |
|---|---|---|
| Web app | **Next.js (App Router) + React 19 + JavaScript** | File routing, SSR for marketing pages, first-class Web Worker/WASM support. |
| Styling | **Tailwind CSS v4 + shadcn/ui** | Copy-paste accessible components; no design system to build. |
| Crypto | **libsodium-wrappers-sumo** | `secretstream` gives chunked authenticated encryption *for free*; Argon2id via `crypto_pwhash`. Sumo build is required for `crypto_pwhash`. |
| ZIP | **fflate** | Streaming `Zip` / `Unzip` classes, tiny, no WASM. |
| Forms | **React Hook Form + Zod resolver** | Shared runtime schemas give client and server the same validation rules; the JavaScript client does not use inferred types. |
| Server state | **SWR** | Cache + revalidate for dashboard; no Redux. |
| Client state | **useState** default, **Zustand** only for the upload-pipeline store | One store, one file. |
| Charts | **Recharts** | Dashboard analytics. |
| Toasts | **Sonner** | One-line notifications. |
| HTTP | **Axios** single instance | Base URL, `withCredentials`, error normalization in one place. |
| API | **Express 5 + TypeScript** | Mandated; small and boring. |
| Validation | **Zod** | Shared runtime schemas and OpenAPI generation; the TypeScript API may infer types locally. |
| ORM | **Prisma** | Type-safe, migrations, and Better Auth has a first-party adapter. |
| Auth | **Better Auth** + email-verification + **Stripe plugin** | Sessions, hashing (scrypt), verification, reset, and subscription sync — all configuration, not code. |
| Billing | **Stripe Checkout + Customer Portal** | Zero billing UI to build. Portal handles upgrades, downgrades, invoices, cards. |
| Email | **Brevo** via Better Auth hooks | Transactional only. |
| Storage | **Cloudflare R2** via `@aws-sdk/client-s3` + `s3-request-presigner` | S3-compatible, **zero egress fees**, multipart upload, lifecycle rules. |
| Background jobs | **pg-boss** in-process, best-effort on the free tier | Uses the same Postgres. No Redis or separate worker service; security does not depend on a job running at an exact time. |
| Security headers | **Helmet** (API) + Next.js `headers()` (web) | Config only. |
| Rate limiting | **Cloudflare WAF rules** (edge) + **express-rate-limit** (app) | Edge rules are free and require zero code. |
| API docs | **zod-to-openapi** + Swagger UI | Generated from the same Zod schemas already required for validation. |

### 4.2 Things We Deliberately Do **Not** Build

| Not built | Used instead | Code saved |
|---|---|---|
| Custom crypto primitives | libsodium | ~all of it, plus the risk |
| Custom auth, sessions, hashing, reset flows | Better Auth | ~1500 LOC |
| Billing pages, proration, invoices, dunning | Stripe Checkout + Portal | ~1200 LOC |
| File upload proxy / chunk reassembly service | R2 multipart + presigned URLs | ~800 LOC + servers |
| Custom ZIP | fflate | ~600 LOC |
| Email templates engine + SMTP | Brevo templates | ~400 LOC |
| Job queue / scheduler infra | pg-boss | Redis + a worker service |
| Admin panel | Direct SQL + Stripe dashboard + Cloudflare dashboard | An entire app |
| Resumable-upload protocol | R2 multipart part retry (free side effect) | ~500 LOC |

---

## 5. Deployment Architecture

### 5.1 Topology

```mermaid
flowchart TB
    User(("User"))
    subgraph CFE["Cloudflare"]
        DNS["DNS + TLS"]
        WAF["WAF + Rate Limiting Rules"]
    end

    subgraph Hosting["Application Hosting"]
        Pages["Cloudflare Pages — Free<br/>web domain<br/>Next.js"]
        Render["Render Web Service — Free<br/>separate API domain<br/>Express + pg-boss"]
    end

    Neon[("Neon — Free<br/>PostgreSQL")]
    R2[("R2 bucket: obscura-objects<br/>private, lifecycle rule")]
    Stripe["Stripe"]
    Brevo["Brevo"]

    User --> DNS --> WAF
    WAF --> Pages
    WAF --> Render
    Pages -. "browser calls" .-> Render
    Render --> Neon
    Render --> R2
    Render <--> Stripe
    Render --> Brevo
    User -. "presigned PUT/GET<br/>direct, bypasses app servers" .-> R2
```

### 5.2 Domain Strategy — **critical decision**

The web app and API are separate origins, configured independently per environment:

| Origin | Serves |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Next.js web app |
| `NEXT_PUBLIC_API_URL` | Express API |
| `<account>.r2.cloudflarestorage.com` | R2 S3 endpoint (presigned only) |

**Implications:** browser API calls are cross-origin and use `credentials: 'include'`. The API issues a host-only `HttpOnly; Secure; SameSite=None` session cookie; it must not set a shared `Domain` attribute. API CORS permits only the configured web origin with credentials, never `*`. Every state-changing request verifies the `Origin` header against `WEB_ORIGIN` as CSRF protection. Deployments must account for browser privacy modes that can restrict cross-site cookies.

### 5.3 Environments

| Env | Web | API | DB | Bucket | Stripe |
|---|---|---|---|---|---|
| Local | `localhost:3000` | `localhost:4000` | Docker Postgres | `obscura-dev` | development Stripe configuration |
| Staging | Cloudflare Pages — Free | Render Web Service — Free | Neon — Free, separate project | `obscura-staging` | non-production Stripe configuration |
| Production | Cloudflare Pages — Free | Render Web Service — Free | Neon — Free | `obscura-objects` | live mode |

### 5.4 Free-tier operating model

The frontend is deployed on **Cloudflare Pages Free**, the API on a **Render Free Web Service**, and PostgreSQL on **Neon Free**. Render free services spin down after inactivity, so the first request after idle can incur a cold start and pg-boss cannot be treated as an always-on scheduler. It is used only for best-effort maintenance while the API is active.

Expiry and revocation are enforced synchronously in every public-access and authorization query using `expiresAt`, `status`, and atomic SQL; an overdue background job can never grant access. R2 lifecycle rules are the deletion backstop for expired objects and incomplete multipart uploads. A paid, always-on Render service is required before relying on prompt background processing, retries, or scheduled cleanup.

---

## 6. Security Architecture and Trust Boundaries

### 6.1 Trust Boundaries

```mermaid
flowchart TB
    subgraph T1["ZONE 1 — Sender device (TRUSTED)"]
        P1["Plaintext files"]
        Z1["ZIP archive"]
        K1["Content key CEK<br/>Link secret LS"]
    end
    subgraph T2["ZONE 2 — Transport (HTTPS)"]
        C1["Ciphertext<br/>Opaque metadata"]
    end
    subgraph T3["ZONE 3 — Obscura servers (UNTRUSTED for content)"]
        M1["Share metadata<br/>Wrapped key blob<br/>Password verifier hash"]
        O1["Encrypted objects in R2"]
    end
    subgraph T4["ZONE 4 — Recipient device (TRUSTED)"]
        D1["Decrypted ZIP"]
        F1["Original files"]
    end

    P1 --> Z1 --> C1
    K1 -. "never crosses this line" .-> T3
    C1 --> M1
    C1 --> O1
    O1 --> D1 --> F1
    K1 -. "crosses only via URL fragment,<br/>never sent to server" .-> T4
```

### 6.2 What the server knows and does not know

| Server **knows** | Server **cannot derive** |
|---|---|
| Account identity, email, subscription tier | Any plaintext file byte |
| Share ID, created/expiry timestamps, status | The content encryption key (CEK) |
| Encrypted object size and storage key | The link secret (LS) |
| File **count** and configured limits | **File names or extensions** |
| Usage count, access timestamps, coarse country | The share password |
| Wrapped-key blob, KDF salt/params, verifier hash | Anything useful from the wrapped blob without LS |

### 6.3 Defense in depth

| Layer | Control |
|---|---|
| Edge | Cloudflare TLS 1.2+, HSTS, DDoS, WAF rate-limit rules |
| Transport | HTTPS everywhere; HTTP → HTTPS redirect; no mixed content |
| Browser | Strict CSP, SRI on any external script, Service Worker scoped to `/sw.js` |
| Session | Host-only HttpOnly + Secure + SameSite=None cookies, rotation on login, server-side invalidation on logout |
| API | Zod validation on every input, ownership checks on every share mutation, Helmet headers, strict credentialed CORS allowlist, Origin validation for CSRF protection |
| Data | Ciphertext-only storage, no plaintext keys or passwords, no filenames |
| Storage | Private bucket, no public access, short-lived presigned URLs only, CORS locked to app origin |
| Lifecycle | Server-side status checks + app cleanup + R2 lifecycle backstop |

### 6.4 Content Security Policy (web app)

```
default-src 'self';
script-src 'self' 'wasm-unsafe-eval';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self';
connect-src 'self' <API_ORIGIN> https://*.r2.cloudflarestorage.com;
worker-src 'self' blob:;
object-src 'none';
base-uri 'none';
form-action 'self';
frame-ancestors 'none';
upgrade-insecure-requests;
```

`'wasm-unsafe-eval'` is required for libsodium's WASM build. No analytics, tag managers, or third-party scripts are permitted on `/s/*` (the share-access route) — that route handles the key material.

### 6.5 Honest statement of the zero-knowledge limit

Obscura is **zero-knowledge-oriented**, not cryptographically zero-knowledge against Obscura itself. Because the client code is served by Obscura, a malicious or compromised server could ship JavaScript that exfiltrates the fragment key. This is inherent to all browser-delivered E2EE products and must be stated plainly in the public security page.

Mitigations adopted: strict CSP, no third-party scripts on crypto routes, immutable and reviewable public builds, subresource integrity, and a documented policy that the `/s/*` route never loads dynamic third-party code. Metadata described in §6.2 is also explicitly *not* hidden (SRS §54).

---

## 7. Cryptographic Architecture (the core of the system)

This section resolves SRS SC-06 and §28.3 — the mandatory pre-implementation decision.

### 7.1 Primitives

| Purpose | Primitive | libsodium call |
|---|---|---|
| Content encryption | XChaCha20-Poly1305 **secretstream** | `crypto_secretstream_xchacha20poly1305_*` |
| Key wrapping | XSalsa20-Poly1305 secretbox | `crypto_secretbox_easy` / `_open_easy` |
| Password KDF | **Argon2id** | `crypto_pwhash` |
| Subkey derivation | BLAKE2b KDF | `crypto_kdf_derive_from_key` |
| Key mixing / hashing | BLAKE2b | `crypto_generichash` |
| Random | CSPRNG | `randombytes_buf` |
| Verifier hash (server) | SHA-256 + timing-safe compare | Node `crypto` |

No algorithm is implemented by hand. No mode is composed by hand.

**Why `secretstream`:** it is purpose-built for exactly this problem — encrypting a stream in chunks with per-chunk authentication, automatic nonce management, and protection against reordering, duplication, and truncation (the final chunk carries `TAG_FINAL`). Using it means the chunked-processing requirement of SRS §10 costs roughly twenty lines of code instead of a bespoke construction.

### 7.2 Key Hierarchy

```mermaid
flowchart TB
    LS["Link Secret LS<br/>32 random bytes<br/>lives in the URL fragment"]
    PW["Share password<br/>optional, user-chosen"]
    Salt["KDF salt<br/>16 random bytes, stored server-side"]
    MK["MK = Argon2id: password, salt"]
    AT["authToken = KDF: MK, subkey 1<br/>sent to server"]
    WP["wrapPart = KDF: MK, subkey 2<br/>never sent"]
    WK["wrapKey = BLAKE2b: LS concat wrapPart"]
    CEK["CEK<br/>32 random bytes<br/>encrypts the ZIP"]
    Blob["keyWrap = secretbox: CEK, wrapKey<br/>stored server-side, useless alone"]
    Hash["SHA-256 of authToken<br/>stored server-side"]

    PW --> MK
    Salt --> MK
    MK --> AT --> Hash
    MK --> WP --> WK
    LS --> WK
    CEK --> Blob
    WK --> Blob
```

Rules that follow from this hierarchy:

- The **CEK never appears in the URL**. Only LS does. This means the server's stored `keyWrap` is unopenable without the link, and the link alone is unopenable without the password (when one is set).
- When **no password** is set, `wrapKey = BLAKE2b(LS)` — the identical code path with an empty `wrapPart`. One branch, not two implementations.
- Because the CEK is wrapped rather than embedded, a future "change share password without re-uploading" feature is a pure re-wrap operation. No re-encryption of the object.

### 7.3 Key Delivery: the URL Fragment

**Decision:** the link secret travels in the URL **fragment**.

```
https://<web-origin>/s/aK7xQ2mB9vL4pR1nTzYc8w#3mFq7Zt0Xv2bNhS5kLpWcJdRgAyU1eOi9QsHzM4TfVn0
                      └────── share ID ──────┘ └──────── base64url(LS), 43 chars ────────┘
```

| Property | Guarantee |
|---|---|
| Never transmitted | Browsers do not send the fragment in the HTTP request line |
| Never in server logs | It never reaches any server, proxy, or CDN |
| Never in `Referer` | Fragments are stripped from referrers |
| Available to JS | `window.location.hash` on the recipient page |

Client-side handling rules:

1. Read the fragment **once**, in a client component, into memory. Never write it to `localStorage`, `sessionStorage`, IndexedDB, or cookies.
2. Never place it in any `fetch` URL, header, body, query string, or error report.
3. Zero the buffer after use (`sodium.memzero`) on a best-effort basis.
4. Never render it into the DOM except inside the sender's "copy link" field.
5. The share page must not load third-party scripts (§6.4).

**Alternatives rejected:** server-held keys (breaks ZK entirely); password-only derived keys (weak entropy, offline attack on a stolen blob); out-of-band key exchange (unusable for anonymous recipients); public-key exchange with recipients (requires recipient accounts, violates BR-04).

### 7.4 Content Encryption Format

The R2 object is a self-describing binary stream:

```
┌──────────────────────── Obscura Encrypted Object v1 ─────────────────────────┐
│ offset 0   : magic          "OBSC"           4 bytes                          │
│ offset 4   : version        0x01             1 byte                           │
│ offset 5   : flags          0x00             1 byte   (reserved)              │
│ offset 6   : chunkSizeLog2  0x14 = 1 MiB     1 byte                           │
│ offset 7   : reserved       0x00             1 byte                           │
│ offset 8   : secretstream header             24 bytes                         │
│ offset 32  : chunk 0        (plaintext chunk + 17 bytes overhead)             │
│             chunk 1 ... chunk n-1                                             │
│             final chunk carries TAG_FINAL                                     │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Plaintext chunk size:** 1 MiB. Ciphertext chunk: 1 MiB + 17 bytes (`ABYTES`).
- Because the chunk size is fixed and recorded, the recipient can parse the stream with a trivial fixed-size reader — no length prefixes, no framing bugs.
- The 8-byte preamble makes the format versionable and makes a wrong-format object fail fast and loudly.
- Overhead for a 5 GB share: ~85 MB of Poly1305 tags (0.0017%). Acceptable.

**Integrity (FR-29, FR-30, FR-57, FR-58, BR-13):** each chunk is independently authenticated. A modified, reordered, duplicated, or truncated stream fails `crypto_secretstream_..._pull`, which throws. The pipeline **aborts immediately**, the partially written output is discarded, and the UI shows an integrity-failure state. No partially decrypted data is ever surfaced as a download.

### 7.5 Password Protection Model

Password protection is an **additional factor**, layered on top of the link secret — it never replaces it (BR-24).

**Sender, when enabling a password:**

```
salt      = randombytes(16)
MK        = crypto_pwhash(32, password, salt, OPS=3, MEM=64 MiB, ALG=ARGON2ID13)
authToken = crypto_kdf_derive_from_key(32, 1, "obscAUTH", MK)
wrapPart  = crypto_kdf_derive_from_key(32, 2, "obscWRAP", MK)
wrapKey   = crypto_generichash(32, LS || wrapPart)
keyWrap   = crypto_secretbox_easy(CEK, nonce, wrapKey)
→ POST to server: { salt, kdfParams, nonce, keyWrap, authToken }
   Server stores: salt, kdfParams, nonce, keyWrap, sha256(authToken)
```

**Recipient:**

```mermaid
sequenceDiagram
    participant R as Recipient browser
    participant A as Express API
    participant DB as PostgreSQL

    R->>A: GET /shares/:id/public
    A->>DB: status, hasPassword, kdfSalt, kdfParams
    A-->>R: metadata (no keyWrap yet)
    Note over R: user enters password<br/>MK = Argon2id(password, salt)<br/>authToken = KDF(MK,1)
    R->>A: POST /shares/:id/authorize { authToken }
    A->>DB: timing-safe compare sha256(authToken)
    alt mismatch
        A-->>R: 401 invalid password — no usage consumed
    else match
        A->>DB: atomic consume-one-use
        A-->>R: { keyWrap, nonce, downloadUrl, grantToken }
        Note over R: wrapKey = BLAKE2b(LS || KDF(MK,2))<br/>CEK = secretbox_open(keyWrap, wrapKey)
    end
```

Three properties worth noting:

1. **`keyWrap` is released only after successful password verification.** An attacker who holds the link but not the password cannot download the blob and brute-force it offline; they must attack online, where rate limiting applies.
2. Even if the database leaks, `keyWrap` is useless — the attacker lacks LS, which exists only inside links.
3. `authToken` is a 256-bit high-entropy value, so the server's SHA-256 storage is sufficient; there is no need for a second slow hash server-side. Argon2id has already done the expensive work on the client.

**Argon2id parameters:** `opslimit = 3`, `memlimit = 64 MiB`, `ALG_ARGON2ID13`. Mobile-safe (≈300–600 ms). Parameters are stored per share so they can be raised later without breaking existing shares.

**Password rules:** minimum 10 characters, checked against a short common-password list client-side, empty rejected, never logged, never returned by any API (SRS §29.7). Argon2id runs inside the Web Worker to avoid blocking the UI.

### 7.6 Cryptographic Operation Map

| Operation | Where | Input | Output |
|---|---|---|---|
| Generate CEK, LS, salt, nonce | Sender browser | CSPRNG | 32/32/16/24 bytes |
| Derive MK | Sender + recipient browser | password + salt | 32 bytes |
| Wrap CEK | Sender browser | CEK, wrapKey | `keyWrap` blob |
| Encrypt chunk | Sender Web Worker | ZIP chunk, CEK | ciphertext chunk |
| Verify password | Server | `authToken` | boolean |
| Unwrap CEK | Recipient browser | `keyWrap`, LS, MK | CEK |
| Decrypt + verify chunk | Recipient Web Worker | ciphertext chunk, CEK | plaintext chunk or **abort** |

The server appears exactly once in this table, and only for a boolean.

---

## 8. Client Architecture (Next.js)

### 8.1 Route Map

```
app/
├── (marketing)/
│   ├── page.jsx                  Landing
│   ├── pricing/page.jsx
│   └── security/page.jsx         Honest ZK explanation (§6.5)
├── (auth)/
│   ├── login/page.jsx
│   ├── register/page.jsx
│   ├── forgot-password/page.jsx
│   ├── reset-password/page.jsx
│   └── verify-email/page.jsx
├── (app)/                        Session-guarded layout
│   ├── dashboard/page.jsx        Share list + status + analytics
│   ├── share/new/page.jsx        Create-share wizard
│   ├── share/[id]/page.jsx       Share details, analytics, revoke
│   ├── billing/page.jsx          Tier + Stripe Portal button
│   └── settings/page.jsx         Account settings
└── s/[shareId]/page.jsx          PUBLIC recipient page — no third-party scripts
```

`s/[shareId]` is rendered as a **client component with no SSR data fetching**, because the fragment is only available in the browser. It must stay lean: no analytics, no chat widgets, no fonts from third parties.

### 8.2 Component and Module Layout

```
src/
├── lib/
│   ├── api.js            Axios instance: baseURL, withCredentials, error normalizer
│   ├── auth-client.js    Better Auth React client
│   ├── crypto/
│   │   ├── sodium.js     Lazy singleton init of libsodium
│   │   ├── keys.js       CEK/LS generation, wrap, unwrap, Argon2id
│   │   └── format.js     Object header encode/decode, chunk constants
│   ├── pipeline/
│   │   ├── worker.js     THE Web Worker: zip→encrypt→emit / fetch→decrypt→unzip
│   │   ├── client.js     postMessage wrapper + progress events
│   │   └── uploader.js   Multipart part scheduler with retries
│   ├── download/
│   │   ├── sw-client.js  Service-worker streaming download helper
│   │   └── fallback.js   Blob fallback for small shares
│   └── tiers.js          Re-export from @obscura/shared
├── stores/upload-store.js   Zustand: the only global store
└── components/...
public/sw.js                  Service worker (streaming download)
```

### 8.3 State Management

| State | Mechanism | Rationale |
|---|---|---|
| Form fields, modals, toggles | `useState` + React Hook Form | Local by nature |
| Dashboard, share details, subscription | **SWR** | Cache, revalidate, optimistic revoke |
| Upload pipeline progress and phase | **Zustand** (single store) | Written by worker callbacks, read by several unrelated components, must survive navigation within the wizard |
| Session | Better Auth React hooks | Provided |

No other global state is permitted (SRS §44).

### 8.4 The Processing Pipeline

All heavy work runs in **one Web Worker**. The main thread only renders progress. This is what keeps a 5 GB upload from freezing the tab.

```mermaid
flowchart LR
    subgraph Main["Main thread"]
        Files["File[] from input"]
        UI["Progress UI"]
    end
    subgraph W["Web Worker"]
        Zip["fflate Zip<br/>ZipPassThrough / STORE"]
        Buf["1 MiB chunker"]
        Enc["secretstream push"]
        Part["16 MiB part buffer"]
    end
    R2[("R2 multipart")]

    Files -->|"transferable File handles"| Zip
    Zip --> Buf --> Enc --> Part
    Part -->|"presigned PUT, concurrency 3"| R2
    Enc -.->|"progress messages"| UI
```

**Chunk and part sizing:**

| Constant | Value | Reason |
|---|---|---|
| Plaintext chunk | 1 MiB | Good crypto/overhead balance; smooth progress |
| Ciphertext chunk | 1 MiB + 17 B | secretstream `ABYTES` |
| Multipart part size | **16 MiB** | Above R2's 5 MiB minimum; 5 GB → 320 parts, far under the 10,000 limit |
| Upload concurrency | 3 | Saturates typical uplinks; peak buffer ≈ 48 MiB |
| Download concurrency | 1 | Sequential stream is mandatory for secretstream ordering |

> **R2 constraint to respect:** R2 requires every multipart part except the last to be *exactly the same size*. The part buffer therefore flushes at exactly 16 MiB and only the final flush may be short.

**Why STORE (no compression) in the ZIP:** files are encrypted immediately afterwards, so compression buys little for the media/archive types that dominate real usage; it costs CPU on mobile; it makes the final object size unpredictable, which would complicate part planning, progress, and tier enforcement. With STORE, `objectSize ≈ Σ fileSizes + zipOverhead + cryptoOverhead` and is known before the upload begins. Predictability is worth more here than a few percent of bytes.

### 8.5 Upload Orchestration

```mermaid
sequenceDiagram
    autonumber
    participant UI
    participant W as Worker
    participant API as Express API
    participant R2

    UI->>API: POST /shares (settings + crypto params + expected size)
    API-->>UI: shareId, uploadId, objectKey, first 50 presigned part URLs
    UI->>W: start(files, CEK, partUrls)
    loop per 16 MiB part
        W->>W: zip → chunk → encrypt
        W->>R2: PUT part n (presigned)
        R2-->>W: ETag
        W-->>UI: progress
        opt part URLs running low
            UI->>API: POST /shares/:id/parts {from,count}
            API-->>UI: next 50 URLs
        end
    end
    W-->>UI: done(etags, objectSize)
    UI->>API: POST /shares/:id/complete {parts, objectSize}
    API->>R2: CompleteMultipartUpload + HeadObject
    API-->>UI: status ACTIVE
    UI->>UI: build link = /s/{id}#{base64url(LS)}
```

**Retry policy:** each part is retried up to 3 times with exponential backoff (1s, 3s, 9s). A part failure never restarts the whole upload — this is resumability for free (SRS §31). If a presigned part URL has expired, the client requests a fresh URL for that specific part number and retries.

**Abort:** navigating away or cancelling calls `POST /shares/:id/abort`, which issues `AbortMultipartUpload` and marks the share `FAILED`. A safety-net job also aborts any multipart upload stuck in `UPLOADING` for over 24 hours.

### 8.6 Download and Extraction Strategy

The hardest client problem is writing multi-gigabyte output to disk without buffering it in RAM. The chosen strategy uses one primary path and two fallbacks, in this order:

```mermaid
flowchart TB
    Start["Authorized presigned GET"] --> Fetch["fetch → response.body ReadableStream"]
    Fetch --> Dec["TransformStream: secretstream pull + verify"]
    Dec --> Q{"How many files<br/>in the archive?"}
    Q -->|"1 file"| One["fflate Unzip stream → single entry"]
    Q -->|"2 or more"| Many["Deliver the decrypted ZIP itself"]
    One --> Sink
    Many --> Sink
    Sink{"Output sink"} -->|"Chromium"| FSA["File System Access API<br/>showSaveFilePicker → WritableStream"]
    Sink -->|"Others"| SW["Service Worker streaming response"]
    Sink -->|"SW unavailable and size < 150 MB"| Blob["Blob + object URL"]
```

**Why multi-file shares are delivered as the ZIP by default:** a ZIP is a sequential container, so genuinely streaming *N* separate files to disk means *N* sequential passes or *N* simultaneous downloads, both of which browsers handle badly and which multiply code. Delivering the original archive is one stream, preserves every original filename and extension inside it (FR-23, FR-24, FR-61, FR-62), and every operating system opens it natively. The recipient UI additionally **lists the archive contents while streaming** (fflate's `Unzip` surfaces entry names as they pass), and for shares under 150 MB offers per-file "extract and save" buttons using in-memory extraction. This satisfies FR-60 through FR-66 with a fraction of the code and none of the memory risk.

**Service Worker sink:** `public/sw.js` intercepts `GET /__download/<ticket>`. The page registers a `ReadableStream` against a ticket, then sets `location.href` to the ticket URL; the worker responds with that stream plus `Content-Disposition: attachment`. The browser's own download manager handles disk writing and progress. This is ~60 lines, works in every modern browser, and requires no third-party library.

**Integrity gate:** the decrypt transform aborts the stream on the first authentication failure. When the sink is the File System Access API, the partial file is removed via `handle.remove()`; when it is the service worker, the stream is errored so the browser marks the download as failed. Corrupt output is never presented as success (FR-59).

### 8.7 Progress Model

A single `phase` enum drives all UI (SRS §69):

**Sender:** `selecting → validating → preparing → zip+encrypt (fused, % of bytes) → uploading (% of parts) → finalizing → ready`
**Recipient:** `checking → password → authorizing → downloading (% of bytes) → decrypting (fused with download) → extracting → saving → done`

Because zip/encrypt/upload are a single fused stream, progress is reported once, by bytes processed, rather than as three misleading sequential bars.

### 8.8 Client-Side Validation

Client validation exists for UX only; the server re-validates everything (P4).

| Check | Rule |
|---|---|
| At least one file | `files.length >= 1` |
| Folder rejection | `<input type="file" multiple>` **without** `webkitdirectory`; additionally reject any `File` with a path separator in `name` or size 0 with type `""` characteristic of directory entries |
| Total size | `Σ size <= tier.maxShareSize` |
| File count | ≤ 500 files per share (browser practicality) |
| Expiry | `<= tier.maxExpiryHours`, chosen from a preset list |
| Usage limit | integer `>= 1`, or "unlimited" |
| Password | length ≥ 10 if enabled |

---

## 9. Backend Architecture (Express)

### 9.1 Layering

Three thin layers. No repositories, no DI container, no CQRS.

```mermaid
flowchart TB
    Req["HTTP request"] --> MW["Middleware chain"]
    MW --> Route["Route handler<br/>parse + authorize + respond"]
    Route --> Service["Service<br/>business rules"]
    Service --> Prisma["Prisma Client"]
    Service --> R2SDK["R2 client"]
    Prisma --> DB[("PostgreSQL")]
    R2SDK --> R2[("R2")]
```

**Rule:** route handlers contain no business logic; services contain no `req`/`res`. That is the entire architectural discipline required.

### 9.2 Middleware Chain (order matters)

```
1. helmet()                         security headers
2. cors({ origin: WEB_ORIGIN, credentials: true })
3. app.set('trust proxy', 1)        + CF-Connecting-IP extraction
4. express.json({ limit: '64kb' })  API only ever receives small JSON
5. pino-http                        request logging with redaction
6. rateLimit (per-route policies)
7. /api/auth/* → toNodeHandler(betterAuth)
8. requireSession / requireOwner    as applicable per route
9. validate(zodSchema)              body/params/query
10. route handler
11. notFound handler
12. errorHandler                    AppError → safe JSON
```

`express.json` is capped at 64 KB deliberately: no file bytes ever reach this server, so any larger body is either a bug or an attack.

### 9.3 Module Map

```
src/
├── index.ts               bootstrap: express + pg-boss in one process
├── config/
│   ├── env.ts             Zod-validated process.env — fails fast on boot
│   ├── auth.ts            Better Auth instance (+ Stripe plugin, Brevo hooks)
│   └── r2.ts              S3Client configured for R2
├── middleware/            error, validate, session, owner, rate-limit
├── modules/
│   ├── shares/            routes, service, schemas   ← the product
│   ├── access/            public share access + authorize + usage consumption
│   ├── storage/           presign create/part/complete/abort/get
│   ├── subscriptions/     tier lookup, checkout, portal, webhook glue
│   └── analytics/         access events + aggregates
├── jobs/                  expire.ts, cleanup.ts, sweep.ts, boss.ts
├── lib/                   tiers.ts (from shared), errors.ts, logger.ts, ids.ts
└── openapi.ts             zod-to-openapi registry + Swagger UI
```

### 9.4 Error Model

One error class, one handler:

```ts
class AppError extends Error {
  constructor(
    public status: number,
    public code: string,        // machine-readable, stable
    message: string,            // user-safe
    public meta?: object        // logged, never returned
  ) { super(message) }
}
```

Every response failure is `{ error: { code, message } }`. Stack traces, Prisma errors, SQL, storage credentials, and internal paths are logged but never returned (SRS §28.10). Unknown exceptions become `500 INTERNAL_ERROR` with a correlation id the user can quote to support.

Canonical codes: `SHARE_NOT_FOUND`, `SHARE_EXPIRED`, `SHARE_REVOKED`, `SHARE_USAGE_EXHAUSTED`, `SHARE_PASSWORD_REQUIRED`, `SHARE_PASSWORD_INVALID`, `TIER_SIZE_EXCEEDED`, `TIER_EXPIRY_EXCEEDED`, `TIER_ACTIVE_SHARES_EXCEEDED`, `UPLOAD_INCOMPLETE`, `RATE_LIMITED`, `UNAUTHENTICATED`, `FORBIDDEN`, `VALIDATION_FAILED`.

**Important enumeration defence:** the public share endpoint returns the *same* `404 SHARE_NOT_FOUND` shape and timing for non-existent, deleted, and cleaned-up shares. Expired and revoked shares return their specific codes only because the sender's recipient needs an accurate message — and those states are not secret.

### 9.5 Backend Responsibilities — explicit boundaries

| The API **does** | The API **never** |
|---|---|
| Authenticate and authorize | Receive plaintext files |
| Validate share settings against tiers | ZIP, encrypt, or decrypt |
| Create/complete/abort uploads (presign only) | Proxy file bytes |
| Enforce expiry, usage, revocation atomically | Store plaintext keys or passwords |
| Record access events | Store filenames |
| Sync subscriptions with Stripe | Hold long-lived storage credentials in the browser |
| Schedule cleanup | Trust any client-supplied limit |

---

## 10. Data Architecture (PostgreSQL + Prisma)

### 10.1 Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ Account : has
    User ||--o| Subscription : has
    User ||--o{ Share : owns
    Share ||--o{ ShareAccess : logs

    User {
        string id PK
        string email UK
        string name
        boolean emailVerified
        datetime createdAt
    }
    Subscription {
        string id PK
        string userId FK
        string plan
        string status
        string stripeCustomerId
        string stripeSubscriptionId
        datetime periodEnd
    }
    Share {
        string id PK "nanoid 22, public"
        string userId FK
        string objectKey
        string uploadId "multipart, nullable"
        enum status
        bigint objectSize
        int fileCount
        int maxUses "nullable = unlimited"
        int usedCount
        datetime expiresAt
        bytes keyWrap
        bytes keyNonce
        boolean hasPassword
        bytes kdfSalt "nullable"
        json kdfParams "nullable"
        string authTokenHash "nullable"
        string tierAtCreation
        datetime createdAt
        datetime activatedAt
        datetime revokedAt
        datetime cleanedAt
    }
    ShareAccess {
        string id PK
        string shareId FK
        enum outcome
        string countryCode "nullable"
        datetime createdAt
    }
```

`User`, `Session`, `Account`, and `Verification` are generated by the Better Auth Prisma CLI — not hand-written.

### 10.2 Share Model — field rationale

| Field | Why it exists | Privacy note |
|---|---|---|
| `id` | Public, unguessable identifier | `nanoid(22)` ≈ 131 bits of entropy; never sequential (SRS §28.9) |
| `objectKey` | R2 object path, `objects/{id}` | Derived, not secret |
| `uploadId` | Multipart session; nulled on completion | |
| `status` | Lifecycle gate | See §10.4 |
| `objectSize` | Quota accounting, progress | Ciphertext size only |
| `fileCount` | Recipient UI ("3 files") | **Names deliberately absent** |
| `maxUses` / `usedCount` | Usage enforcement | `NULL` = unlimited |
| `expiresAt` | Expiry enforcement + job scheduling | |
| `keyWrap`, `keyNonce` | Wrapped CEK | Opaque without LS |
| `hasPassword`, `kdfSalt`, `kdfParams` | Lets recipient derive MK | Salt is not secret |
| `authTokenHash` | Server-side password gate | SHA-256 of a 256-bit token |
| `tierAtCreation` | Audit + downgrade policy | |

**No `fileName`, `mimeType`, `plaintextSize`, `senderIp`, or `recipientIp` columns exist anywhere.** This is a deliberate architectural property (P6, BR-14).

### 10.3 Indexes

```sql
CREATE INDEX idx_share_owner_status  ON "Share" ("userId", "status", "createdAt" DESC);
CREATE INDEX idx_share_expiry_sweep  ON "Share" ("expiresAt") WHERE "status" = 'ACTIVE';
CREATE INDEX idx_share_cleanup       ON "Share" ("status") WHERE "status" = 'CLEANUP_PENDING';
CREATE INDEX idx_access_share_time   ON "ShareAccess" ("shareId", "createdAt" DESC);
```

Partial indexes keep the sweep and cleanup scans tiny even as the table grows.

### 10.4 Share Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT: POST /shares
    DRAFT --> UPLOADING: upload starts
    UPLOADING --> ACTIVE: complete + HeadObject verified
    UPLOADING --> FAILED: abort or 24h timeout
    ACTIVE --> REVOKED: sender revokes
    ACTIVE --> EXPIRED: expiresAt passed
    ACTIVE --> EXHAUSTED: usedCount = maxUses
    REVOKED --> CLEANUP_PENDING
    EXPIRED --> CLEANUP_PENDING
    EXHAUSTED --> CLEANUP_PENDING
    FAILED --> CLEANUP_PENDING
    CLEANUP_PENDING --> DELETED: object removed
    DELETED --> [*]
```

Only `ACTIVE` permits recipient access. Only `ACTIVE` and `UPLOADING` count toward the active-share tier limit. A share never returns to `ACTIVE` from a terminal state (FR-69).

### 10.5 Atomic Operations

**Usage consumption (FR-77, SRS §55–56) — one statement, no transaction, no lock:**

```sql
UPDATE "Share"
   SET "usedCount" = "usedCount" + 1
 WHERE "id" = $1
   AND "status" = 'ACTIVE'
   AND "expiresAt" > now()
   AND ("maxUses" IS NULL OR "usedCount" < "maxUses")
RETURNING "id", "usedCount", "maxUses", "objectKey", "keyWrap", "keyNonce";
```

Zero rows returned ⇒ denied, and the handler then reads the share once more to produce the precise reason. One row returned ⇒ authorized. Because the predicate and the increment are in a single statement, PostgreSQL's row-level locking makes the "usage limit 1, two simultaneous requests" case impossible to bypass.

Immediately after a successful consume, if `usedCount = maxUses`, a second statement flips the status to `EXHAUSTED` and enqueues cleanup. That second write is idempotent and non-critical.

**Active-share limit (FR-86):** enforced inside a transaction at share creation:

```sql
BEGIN;
SELECT count(*) FROM "Share"
 WHERE "userId" = $1 AND "status" IN ('ACTIVE','UPLOADING')
 FOR UPDATE;              -- serializes concurrent creates per user
-- compare with tier limit, then INSERT
COMMIT;
```

### 10.6 Consistency Guarantees (SRS §63)

| Invariant | Mechanism |
|---|---|
| No `ACTIVE` share without a verified object | `HeadObject` before the status flip; both in one transaction |
| No `usedCount > maxUses` | Atomic conditional update (§10.5) |
| No `DELETED` share with a live object | Cleanup deletes the object, *then* writes `DELETED` |
| No active share past `expiresAt` | Runtime predicate + sweep job (belt and braces) |
| No paid tier without Stripe state | Better Auth Stripe plugin is the single writer of subscription rows |

### 10.7 Retention

| Data | Retention |
|---|---|
| Encrypted object | Until share becomes inactive, then cleaned within 15 minutes (R2 lifecycle backstop at 31 days) |
| Share row | 30 days after `DELETED`, then purged by a monthly job |
| `ShareAccess` rows | 90 days |
| Application logs | 14 days |
| Account data | Until account deletion; deletion cascades to shares and objects |

---

## 11. Storage Architecture (Cloudflare R2)

### 11.1 Bucket Layout

| Item | Value |
|---|---|
| Bucket | `obscura-objects` (private — **no public access, no public dev URL**) |
| Object key | `objects/{shareId}` |
| Object body | Obscura Encrypted Object v1 (§7.4) |
| Object metadata | None. No filenames, no user ids, no custom headers |
| Storage class | Standard |

Flat keys are intentional: the share ID is already unguessable, and a flat namespace makes cleanup and lifecycle rules trivial.

### 11.2 Access Model

R2 credentials live **only** on the API server. The browser never holds them.

| Operation | Method | TTL |
|---|---|---|
| Upload part | Presigned `PUT` (`UploadPart`) | 60 min |
| Complete/abort multipart | Server-side SDK call | n/a |
| Download | Presigned `GET` | 15 min |
| Delete | Server-side SDK call from cleanup job | n/a |

A presigned `GET` is validated when the request *starts*; a download already in progress continues past expiry. A 15-minute TTL is therefore safe even for 5 GB transfers, and a `grantToken` (§12.4) lets a recipient re-issue the URL after a network drop **without consuming another use**.

### 11.3 Required R2 CORS Configuration

This is the single most commonly missed configuration step; `ETag` must be exposed or multipart completion silently fails.

```json
[{
  "AllowedOrigins": ["<production-web-origin>", "<staging-web-origin>"],
  "AllowedMethods": ["GET", "PUT", "HEAD"],
  "AllowedHeaders": ["*"],
  "ExposeHeaders": ["ETag", "Content-Length", "Content-Range"],
  "MaxAgeSeconds": 3600
}]
```

### 11.4 Lifecycle Rule (backstop only)

```
Rule: expire-stale-objects
  Prefix: objects/
  Delete objects 31 days after creation
Rule: abort-incomplete-multipart
  Abort incomplete multipart uploads after 1 day
```

The lifecycle rule is a **safety net**, never the access-control mechanism (SRS §40). Application cleanup remains authoritative, and access is always gated by the API.

### 11.5 Cost Model

R2 charges for storage and operations, **not egress**. With aggressive cleanup, steady-state storage is roughly `(active shares) × (average share size)` — for a 30-day Ultra share that is at most 5 GB. Class A operations (PUT parts, multipart) dominate; 16 MiB parts keep part counts low by design.

---

## 12. API Specification

Base URL: `NEXT_PUBLIC_API_URL` (a separate origin from the web app). All responses JSON. Session via a host-only HttpOnly cookie. All bodies validated with Zod; OpenAPI is generated from those same schemas.

### 12.1 Authentication — `/api/auth/*`

Mounted entirely by Better Auth's Express handler. No hand-written routes.

| Route | Purpose |
|---|---|
| `POST /api/auth/sign-up/email` | Register |
| `POST /api/auth/sign-in/email` | Login |
| `POST /api/auth/sign-out` | Logout |
| `POST /api/auth/forget-password` | Request reset |
| `POST /api/auth/reset-password` | Complete reset |
| `GET  /api/auth/verify-email` | Verify email |
| `GET  /api/auth/get-session` | Current session |

### 12.2 Shares (sender, authenticated)

| Method | Path | Body / Notes |
|---|---|---|
| `POST` | `/shares` | `{ fileCount, expectedSize, expiryHours, maxUses|null, hasPassword, keyWrap, keyNonce, kdfSalt?, kdfParams?, authToken? }` → `{ shareId, uploadId, partSize, partUrls[], expiresAt }` |
| `POST` | `/shares/:id/parts` | `{ from, count }` → `{ partUrls[] }` |
| `POST` | `/shares/:id/complete` | `{ parts: [{partNumber, etag}], objectSize }` → `{ status: "ACTIVE", shareId }` |
| `POST` | `/shares/:id/abort` | → `{ status: "FAILED" }` |
| `GET` | `/shares` | `?status=&cursor=&limit=` → paginated list |
| `GET` | `/shares/:id` | Full owner view incl. analytics summary |
| `POST` | `/shares/:id/revoke` | → `{ status: "REVOKED" }` |
| `DELETE` | `/shares/:id` | Revoke + immediate cleanup enqueue |

All `/shares/:id/*` routes pass through `requireOwner`, which loads the share and rejects with `404 SHARE_NOT_FOUND` (not `403`) when the caller is not the owner — non-owners learn nothing.

**Server-side validation at `POST /shares`:** tier expiry cap, tier size cap on `expectedSize`, active-share count, `maxUses >= 1` or null, password fields present iff `hasPassword`. All from `@obscura/shared/tiers` — never from the request.

### 12.3 Public Share Access (recipient, unauthenticated)

| Method | Path | Returns |
|---|---|---|
| `GET` | `/shares/:id/public` | `{ status, hasPassword, fileCount, objectSize, expiresAt, remainingUses|null, kdfSalt?, kdfParams? }` — **no `keyWrap`** |
| `POST` | `/shares/:id/authorize` | `{ authToken? }` → `{ downloadUrl, keyWrap, keyNonce, objectSize, grantToken, expiresIn }` — **consumes one use** |
| `POST` | `/shares/:id/download-url` | `{ grantToken }` → fresh `downloadUrl` — **does not consume a use** |

### 12.4 The `grantToken`

A short-lived (30 min) opaque token, stored in-memory or as a signed JWT, that proves "this browser already legitimately consumed a use for this share". It exists to solve one real problem: a 5 GB download that drops at 80% must be resumable without burning a second use or re-entering the password. It carries `{ shareId, accessId, exp }` and nothing else.

### 12.5 Subscriptions

| Method | Path | Notes |
|---|---|---|
| `GET` | `/subscriptions/me` | Current tier + limits + period end |
| `POST` | `/subscriptions/checkout` | `{ plan }` → Stripe Checkout URL |
| `POST` | `/subscriptions/portal` | → Stripe Customer Portal URL |
| `POST` | `/api/auth/stripe/webhook` | Handled by the Better Auth Stripe plugin |

### 12.6 Analytics

| Method | Path | Notes |
|---|---|---|
| `GET` | `/analytics/shares/:id` | Access events + aggregates for one share |
| `GET` | `/analytics/summary` | 30-day totals for the dashboard charts |

### 12.7 Operational

`GET /health` — liveness plus DB and R2 reachability. `GET /docs` — Swagger UI (staging only, or behind auth in production).

---

## 13. End-to-End Flows

### 13.1 Create and Share

```mermaid
sequenceDiagram
    autonumber
    actor S as Sender
    participant W as Web App + Worker
    participant A as API
    participant DB as Postgres
    participant R2

    S->>W: select files, set expiry / uses / password
    W->>W: validate against tier (UX only)
    W->>W: CEK, LS, salt, nonce = CSPRNG
    W->>W: wrapKey = BLAKE2b(LS || wrapPart); keyWrap = secretbox(CEK)
    W->>A: POST /shares (metadata + keyWrap + authToken)
    A->>A: Zod + tier + active-share checks
    A->>R2: CreateMultipartUpload
    A->>DB: INSERT Share (DRAFT → UPLOADING)
    A-->>W: shareId, uploadId, presigned part URLs
    loop streaming
        W->>W: fflate ZIP (STORE) → 1 MiB chunk → secretstream push
        W->>R2: PUT 16 MiB part (presigned)
        R2-->>W: ETag
    end
    W->>A: POST /shares/:id/complete (etags, objectSize)
    A->>R2: CompleteMultipartUpload + HeadObject
    A->>DB: UPDATE status = ACTIVE, activatedAt = now()
    A->>A: pg-boss.send('share.expire', { id }, { startAfter: expiresAt })
    A-->>W: ACTIVE
    W-->>S: {NEXT_PUBLIC_APP_URL}/s/{id}#{LS}
```

### 13.2 Recipient Download

```mermaid
sequenceDiagram
    autonumber
    actor R as Recipient
    participant W as Web App + Worker + SW
    participant A as API
    participant DB as Postgres
    participant R2

    R->>W: opens /s/{id}#{LS}
    W->>W: read LS from fragment (memory only)
    W->>A: GET /shares/:id/public
    A->>DB: status check
    A-->>W: status, hasPassword, fileCount, size, kdfSalt
    alt password required
        R->>W: enters password
        W->>W: MK = Argon2id(pw, salt) in worker
    end
    W->>A: POST /shares/:id/authorize { authToken? }
    A->>DB: timing-safe verify, then ATOMIC consume-one-use
    A->>R2: presign GET (15 min)
    A->>DB: INSERT ShareAccess (AUTHORIZED)
    A-->>W: downloadUrl, keyWrap, keyNonce, grantToken
    W->>W: CEK = secretbox_open(keyWrap, BLAKE2b(LS || wrapPart))
    W->>R2: GET object (streamed)
    loop per chunk
        R2-->>W: ciphertext chunk
        W->>W: secretstream pull + verify → plaintext
        W->>W: pipe to sink (FSA handle or Service Worker)
    end
    alt integrity failure
        W-->>R: abort, delete partial output, show tamper error
    else success
        W-->>R: file(s) saved; archive contents listed
    end
```

### 13.3 Revocation

```mermaid
sequenceDiagram
    actor S as Sender
    participant A as API
    participant DB
    participant J as pg-boss

    S->>A: POST /shares/:id/revoke
    A->>DB: UPDATE status='REVOKED', revokedAt=now() WHERE id AND userId
    A->>J: send('share.cleanup', { id })
    A-->>S: REVOKED
    Note over A: every subsequent authorize fails the<br/>status='ACTIVE' predicate — instantly
```

### 13.4 Expiry and Cleanup

```mermaid
sequenceDiagram
    participant J as pg-boss
    participant DB
    participant R2

    Note over J: scheduled at creation for expiresAt,<br/>plus a 5-minute sweep as backstop
    J->>DB: UPDATE ACTIVE shares past expiry → EXPIRED → CLEANUP_PENDING
    J->>J: enqueue share.cleanup per share
    J->>R2: DeleteObject(objects/{id})
    alt object already gone
        R2-->>J: 404 → treated as success (idempotent)
    end
    J->>DB: UPDATE status='DELETED', cleanedAt=now()
```

---

## 14. Background Processing and Data Lifecycle

### 14.1 pg-boss Jobs

| Job | Trigger | Idempotent | Retries |
|---|---|---|---|
| `share.expire` | Scheduled at creation with `startAfter = expiresAt`; runs when Render is active | Yes | 3, exponential |
| `share.cleanup` | Enqueued on expiry, revoke, exhaustion, failure | Yes | 5, exponential to 1h |
| `share.sweep` | Cron every 5 minutes while the API is active | Yes | 1 |
| `upload.reap` | Cron hourly while the API is active; R2 lifecycle is the backstop | Yes | 3 |
| `access.prune` | Cron daily while the API is active | Yes | 1 |
| `share.purge` | Cron monthly while the API is active | Yes | 1 |

**Idempotency rule (SRS §65):** cleanup treats an R2 `404` / `NoSuchKey` as success. Running any job twice is always safe.

**Free-tier scheduling constraint:** Render may sleep while a job is due, so these jobs provide eventual maintenance only. Neither is load-bearing for security — the runtime `status = 'ACTIVE' AND expiresAt > now()` predicate is what actually blocks access (FR-74). R2 lifecycle rules provide the durable cleanup backstop. Upgrade the API to an always-on service before making any job's timing a product guarantee.

### 14.2 Bootstrap

pg-boss starts in the same process as Express, after the HTTP server is listening:

```
boot → validate env (Zod) → prisma.$connect → boss.start()
     → register workers → schedule crons → app.listen
```

Graceful shutdown drains in-flight jobs before exit.

---

## 15. Subscription and Billing Architecture

### 15.1 Approach

Better Auth's Stripe plugin owns the entire subscription lifecycle: Checkout session creation, webhook verification, subscription row synchronization, and Customer Portal links. The application writes **zero** billing logic; it only reads `subscription.plan` to look up limits.

```mermaid
flowchart LR
    U["User clicks Upgrade"] --> CO["POST /subscriptions/checkout"]
    CO --> SC["Stripe Checkout hosted page"]
    SC --> WH["Stripe webhook → Better Auth plugin"]
    WH --> DB[("Subscription row updated")]
    U2["User clicks Manage billing"] --> PT["POST /subscriptions/portal"]
    PT --> SP["Stripe Customer Portal<br/>upgrade, downgrade, cancel, invoices, cards"]
    SP --> WH
```

Upgrades, downgrades, proration, failed payments, invoices, and card updates are all handled by the Stripe Portal — no UI to build (FR-88 through FR-91, BR-34).

### 15.2 Tier Definitions — single source of truth

`packages/shared/src/tiers.js`, imported by the web app, the API, and the Zod schemas:

| Tier | Max share size | Max expiry | Max active shares | Max link uses | Price |
|---|---|---|---|---|---|
| `FREE` | 250 MB | 12 hours | 3 | Unlimited* | $0/mo |
| `PRO` | 2 GB | 7 days | 25 | Unlimited* | $12/mo |
| `ULTRA` | 5 GB | 30 days | 75 | Unlimited* | $29/mo |

\* The tier imposes no upper bound; the sender may still set a per-share limit (FR-78, FR-79).

### 15.3 Downgrade Policy (SRS §66)

Implemented exactly as specified, and worth restating because it is a data-loss-prevention rule:

1. Existing active shares **remain valid** until their natural lifecycle ends. Nothing is deleted on downgrade.
2. New shares must satisfy the new tier's limits.
3. If the active-share count already exceeds the new limit, creation is blocked until it falls below — with a clear message naming the number to release.
4. `tierAtCreation` is retained on every share for auditability.

---

## 16. Email Architecture

Brevo is wired into Better Auth's `sendVerificationEmail` and `sendResetPassword` hooks. Templates live in Brevo, so copy changes never require a deploy.

| Email | Trigger | Template |
|---|---|---|
| Verify email | Registration | Brevo template + `{{verifyUrl}}` |
| Reset password | Reset request | Brevo template + `{{resetUrl}}` |
| New sign-in from a new device | Optional, Phase 8 | Brevo template |
| Subscription changed | Stripe webhook | Brevo template |

Emails contain **no share links, no filenames, and no key material** — ever. Obscura sends no marketing email in the initial product (SRS §41: avoid unnecessary communication). Delivery failures are logged and retried once via pg-boss.

---

## 17. Abuse Prevention and Rate Limiting

### 17.1 Layered Controls

```mermaid
flowchart TB
    R["Request"] --> CF["Cloudflare WAF rate-limit rules<br/>zero application code"]
    CF --> EL["express-rate-limit per route"]
    EL --> AUTH["Session + ownership checks"]
    AUTH --> TIER["Tier quota enforcement"]
    TIER --> H["Handler"]
```

### 17.2 Policies

| Endpoint | Limit | Key |
|---|---|---|
| `POST /api/auth/sign-in/email` | 10 / 15 min | IP + email |
| `POST /api/auth/sign-up/email` | 5 / hour | IP |
| `POST /api/auth/forget-password` | 3 / hour | IP + email |
| `POST /shares` | 30 / hour | user id |
| `POST /shares/:id/parts` | 600 / hour | user id |
| `GET /shares/:id/public` | 60 / 10 min | IP + share id |
| `POST /shares/:id/authorize` | **10 / hour** | IP + share id |
| All others | 300 / 15 min | IP or user id |

The authorize limit is the important one: it converts an offline password-guessing problem into an online one bounded at ten attempts per hour per IP per share.

**Failed attempts never consume a share use** (SRS §55) — invalid passwords, expired shares, revoked shares, rate-limit rejections, and malformed requests all short-circuit before the atomic increment.

### 17.3 Scaling note

`express-rate-limit` defaults to in-memory storage, which is correct and free for the single-instance deployment. When a second instance is added, swap the store for `rate-limit-postgresql` — a two-line change, since Postgres is already present. Cloudflare's edge rules remain accurate regardless of instance count.

---

## 18. Observability

| Concern | Tool | Detail |
|---|---|---|
| Structured logs | **pino** + `pino-http` | JSON, request id, user id, route, duration |
| Log redaction | pino `redact` | `password`, `authToken`, `keyWrap`, `hash`, `cookie`, `authorization`, `*.url` for presigned URLs |
| Uptime | **Better Stack / UptimeRobot** on `/health` | DB + R2 reachability |
| Metrics | Postgres queries on a weekly dashboard | Active shares, cleanup backlog, failed jobs, upload failure rate |
| Job health | pg-boss `job` table | Alert when `failed` count > 0 for `share.cleanup` |

**Absolute logging prohibitions (SRS §60):** no plaintext bytes, no CEK/LS, no share passwords, no `authToken`, no presigned URLs, no full share links, no recipient IP addresses. `ShareAccess` records a coarse `countryCode` from the `CF-IPCountry` header and nothing more (SRS §26.2).

---

## 19. Error Handling and Recovery

### 19.1 User-Facing States

| Condition | Message shown | Recovery offered |
|---|---|---|
| Share not found / deleted | "This link is no longer available." | — |
| Expired | "This link expired on {date}." | "Ask the sender for a new link" |
| Revoked | "The sender disabled this link." | Same |
| Usage exhausted | "This link has reached its download limit." | Same |
| Wrong password | "Incorrect password." + attempts remaining | Retry |
| Missing fragment | "This link is incomplete — copy the full link including everything after the #." | — |
| Integrity failure | "This file failed its security check and was not saved." | "Try again" (fresh URL via grantToken) |
| Network drop mid-download | "Download interrupted." | **"Resume"** — reuses grantToken, no extra use consumed |
| Upload part failure | Silent auto-retry ×3, then "Upload failed." | "Retry" — resumes from the failed part |
| Tier exceeded | Names the exact limit and the current tier | "Upgrade" link |
| Active-share limit | "You have {n} of {max} active shares." | "Manage shares" link |

### 19.2 Failure-Mode Matrix

| Failure | Behaviour | Data safety |
|---|---|---|
| Browser tab closed mid-upload | Multipart abandoned; R2 lifecycle aborts it, with pg-boss reaping opportunistically | No partial share becomes usable (FR §31) |
| API down mid-upload | Parts continue to R2; completion retried on recovery | Share stays `UPLOADING` |
| R2 down | Presigning fails fast with a clear error | No state corruption |
| Postgres down | API returns 503; no uploads can start | No orphan objects (multipart never created) |
| Cleanup job fails | pg-boss retries to 1h; R2 lifecycle deletes at 31 days | Access is already blocked by status |
| Stripe webhook missed | Portal state re-syncs on next page load via plugin | Tier may lag minutes, never incorrectly downgrades active shares |
| Clock skew | Expiry evaluated by Postgres `now()` only | Single authoritative clock |

---

## 20. Performance and Memory Budget

### 20.1 Browser Memory Ceiling

Peak resident memory is **independent of file size** by construction:

| Buffer | Size |
|---|---|
| ZIP streaming buffer (fflate, STORE) | ~2 MiB |
| Plaintext chunk in flight | 1 MiB |
| Ciphertext chunk in flight | ~1 MiB |
| Multipart part buffers × 3 concurrent | 48 MiB |
| libsodium WASM + runtime | ~2 MiB |
| **Peak (upload)** | **≈ 55 MiB** |
| **Peak (download, streaming sink)** | **≈ 8 MiB** |

A 5 GB share and a 5 MB share use the same memory. On low-memory devices the part size drops to 8 MiB and concurrency to 2 (detected via `navigator.deviceMemory`), yielding a ~20 MiB ceiling.

The in-memory Blob fallback (§8.6) is the only path with size-proportional memory, and it is capped at 150 MB and only used when neither File System Access nor Service Workers are available.

### 20.2 Backend

| Property | Target |
|---|---|
| Peak API request body | 64 KB |
| Metadata endpoint p95 | < 200 ms |
| `POST /shares` p95 | < 400 ms (includes CreateMultipartUpload) |
| `POST /authorize` p95 | < 150 ms |
| Memory per instance | < 256 MB |

Because no file bytes traverse the API, backend capacity is a function of request count, not transfer volume. A single small instance comfortably serves thousands of concurrent transfers.

### 20.3 Throughput

Upload speed is bounded by the client's uplink and crypto throughput. XChaCha20-Poly1305 in WASM sustains roughly 300–600 MB/s on desktop and 80–200 MB/s on mobile — well above typical network speeds, so **the network is always the bottleneck**, which is the correct design outcome.

---

## 21. Repository Structure and Tooling

A **pnpm workspace monorepo** — one repo, one install, one lint config, shared types across the wire.

```
obscura/
├── apps/
│   ├── web/                     Next.js
│   │   ├── src/app/ ...
│   │   ├── src/lib/crypto/      the differentiated code
│   │   ├── src/lib/pipeline/
│   │   └── public/sw.js
│   └── api/                     Express
│       ├── src/modules/
│       ├── src/jobs/
│       └── prisma/schema.prisma
├── packages/
│   └── shared/                  THE contract
│       ├── src/tiers.js         limits — one source of truth
│       ├── src/schemas.js       Zod schemas used by both sides
│       └── src/crypto-consts.js chunk size, header layout, versions
├── docker-compose.yml           local Postgres
├── pnpm-workspace.yaml
└── turbo.json                   optional, caches builds
```

**Why the `shared` package matters for "least code":** the tier table, the request schemas, and the binary format constants exist exactly once. Changing the Pro tier's size limit is a one-line edit that simultaneously updates client validation, server validation, the OpenAPI document, and the pricing page.

Tooling: JavaScript for the web app; TypeScript strict mode for the API; ESLint + Prettier; and `t3-env`-style Zod env validation that fails the boot on a missing variable. Shared schemas provide runtime validation rather than frontend type inference.

---

## 22. Implementation Roadmap

Ordered so that each phase produces something demonstrable and nothing is built twice.

| Phase | Deliverable | Exit criterion |
|---|---|---|
| **0 — Skeleton** | Monorepo, shared package, Docker Postgres, Prisma, Express boot, Next.js shell, env validation | `/health` green locally |
| **1 — Identity** | Better Auth (register, login, sessions, verify, reset), Brevo, guarded layout | A user can register, verify, log in, log out |
| **2 — Crypto core** | `crypto/` module + Web Worker: key generation, wrap/unwrap, secretstream encrypt/decrypt, object format, fflate zip/unzip — no UI | Round-trip a 1 GB file in-browser with bounded memory |
| **3 — Storage** | R2 bucket, CORS, presign endpoints, multipart create/part/complete/abort, reaper job | A file is uploaded to R2 from the browser and verified opaque |
| **4 — Sharing** | Share model, create/complete, link generation with fragment, public metadata, authorize with atomic usage, presigned GET | Full sender→recipient round trip, no password |
| **5 — Recipient UX** | Streaming download sinks, integrity abort handling, archive listing, progress, error states | Round trip works on Chrome, Firefox, Safari |
| **6 — Password layer** | Argon2id, authToken gate, gated `keyWrap` release, attempt limiting | Password protection is integrated |
| **7 — Lifecycle** | Revoke, expiry job, sweep, cleanup, idempotency, R2 lifecycle rule | Lifecycle controls are integrated |
| **8 — Dashboard** | Share list, detail, status, revoke, Recharts analytics, settings | Sender can fully manage shares |
| **9 — Subscriptions** | Stripe products, Checkout, Portal, Better Auth Stripe plugin, tier enforcement, downgrade policy | Upgrade and downgrade flows are integrated |
| **10 — Hardening** | Helmet, CSP, rate limits, log redaction, OpenAPI docs | Security controls are integrated |
| **11 — Release** | Production deployment and security page | Acceptance criteria (SRS §82) fully met |

**Phase 2 before any UI is the single most important sequencing decision in this document.** The crypto pipeline is the only genuinely hard part; building it in isolation avoids discovering a memory or streaming problem after the UI is built around it.

### MVP cut line

Phases 0–8 plus the Free tier constitute the MVP defined in SRS §80. Phase 9 can follow the first release.

---

## 23. Architecture Decision Records (ADRs)

| # | Decision | Alternatives rejected | Consequence |
|---|---|---|---|
| **ADR-01** | Key delivered in the **URL fragment** | Server-held key (breaks ZK); password-derived key (low entropy); recipient keypairs (needs accounts) | Link possession = decryption capability; link hygiene must be communicated to users |
| **ADR-02** | **libsodium `secretstream`** for content | Manual AES-GCM chunking; Web Crypto per-chunk | Chunking, nonces, ordering, and truncation protection come free |
| **ADR-03** | **Wrap the CEK**; fragment carries a link secret, not the CEK | Fragment = CEK directly | Server blob is useless alone; password is a true second factor; future password change without re-upload |
| **ADR-04** | `keyWrap` released **only after** password verification | Return it with public metadata | Offline password cracking is impossible; costs one extra round trip |
| **ADR-05** | ZIP uses **STORE**, no compression | Deflate | Predictable size, no CPU cost, simpler planning; slightly larger transfers for text |
| **ADR-06** | **R2 multipart** with presigned part URLs | Single presigned PUT; backend proxy | 5 GB support, bounded memory, free resumability; ~150 LOC of orchestration |
| **ADR-07** | Multi-file shares download as the **decrypted ZIP**; single-file shares as the original file | Extract N files to disk individually | One stream, all names preserved, far less code and risk; per-file extraction offered under 150 MB |
| **ADR-08** | Output sink: **File System Access API → Service Worker → Blob** | StreamSaver.js; always Blob | No size ceiling on the primary paths; no third-party dependency |
| **ADR-09** | All heavy work in **one Web Worker** | Main thread; multiple workers | UI never blocks; one message protocol to maintain |
| **ADR-10** | **Separate origins** for web and API | Shared apex domain | Independent hosting and API URL configuration; credentialed CORS, `SameSite=None`, and Origin validation are required |
| **ADR-11** | **pg-boss in the API process** | Redis + BullMQ; separate worker service | One deployment and one database; on Render Free, jobs are best-effort maintenance rather than an always-on guarantee |
| **ADR-12** | Usage consumed via **one atomic UPDATE** | SELECT-then-UPDATE; advisory locks; Redis counters | Race condition structurally impossible; no extra dependency |
| **ADR-13** | **No filenames stored server-side** | Store for nicer dashboard UX | Stronger ZK claim; dashboard shows counts and sizes only |
| **ADR-14** | Share IDs are **`nanoid(22)`** | UUIDv4; sequential ids | 131 bits of entropy, URL-safe, short, non-enumerable |
| **ADR-15** | **Better Auth + Stripe plugin** over custom auth/billing | Hand-rolled auth; raw Stripe integration | Thousands of lines and a class of vulnerabilities avoided |
| **ADR-16** | **Monorepo with a shared contract package** | Two repos; duplicated types | Tier limits and schemas exist once |
| **ADR-17** | **`grantToken`** for download resumption | Re-authorize (consumes a use); long presigned TTLs | Resumable downloads without weakening usage limits |

---

## 24. Risks and Mitigations

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Server-delivered JS could exfiltrate the key | Breaks the ZK claim | Low | Strict CSP, no third-party scripts on `/s/*`, documented honestly (§6.5), reviewable builds |
| User shares the link over an insecure channel | Content exposed | **High** | This is the primary residual risk: educate in-product, promote password protection, short expiries, and low use limits |
| Browser lacks File System Access **and** Service Workers | Large downloads fail | Low | 150 MB Blob fallback + explicit unsupported-browser message |
| Mobile memory pressure on 5 GB shares | Tab crash | Medium | Adaptive part size/concurrency; clear device-limit warning above 2 GB on mobile |
| R2 CORS or ETag exposure misconfigured | Uploads silently fail | Medium | Configuration is reviewed during deployment |
| R2 free-tier storage exhausted | Uploads blocked | Medium | Aggressive cleanup, lifecycle backstop, storage alert at 80% |
| Cleanup job persistently failing | Stale ciphertext retained | Low | Retries to 1h, alerting on the pg-boss failed count, R2 lifecycle as final backstop |
| User loses the link | Content unrecoverable | Medium | By design and stated plainly at creation time; sender can always re-share from their own copy |
| Argon2id too slow on old mobiles | Password UX degraded | Medium | Interactive parameters (64 MiB / ops 3), run in a worker, progress indicator |
| Stripe webhook missed | Tier lag | Low | Plugin re-syncs on session read; never auto-downgrades active shares |

---

## 25. Requirements Traceability

### 25.1 BRD Coverage

| BRD | Realized by |
|---|---|
| BR-01…BR-03 | Better Auth (§12.1), guarded app routes (§8.1) |
| BR-04 | Public access endpoints (§12.3), no session required |
| BR-05…BR-07 | File selection + ZIP pipeline (§8.4) |
| BR-08 | Tier validation at `POST /shares` (§12.2, §15.2) |
| BR-09…BR-11 | Client crypto pipeline (§7, §8.4, §8.6) |
| BR-12 | Fragment key delivery + key wrapping (§7.2, §7.3) |
| BR-13 | secretstream per-chunk authentication (§7.4) |
| BR-14 | Metadata minimalism (§6.2, §10.2) |
| BR-15…BR-21 | Share model, state machine, atomic access (§10.4, §10.5) |
| BR-22…BR-24 | Password model (§7.5) |
| BR-25…BR-29 | Dashboard + analytics + active-share limit (§8.1, §10.5) |
| BR-30…BR-34 | Stripe + Better Auth plugin (§15) |
| BR-35…BR-38 | Lifecycle + pg-boss + R2 lifecycle (§14) |
| BR-39…BR-43 | Edge + app rate limiting, authorization (§17, §9.2) |
| BR-44…BR-48 | Flows and progress model (§13, §8.7, §19.1) |

### 25.2 SRS Functional Requirement Coverage

| SRS FR range | Realized by |
|---|---|
| FR-01…FR-12 (accounts, auth) | §12.1 Better Auth; §16 Brevo |
| FR-13…FR-19 (file selection) | §8.8 client validation; §12.2 server re-validation |
| FR-20…FR-25 (ZIP) | §8.4 fflate STORE pipeline |
| FR-26…FR-31 (encryption) | §7.1–§7.4 |
| FR-32…FR-39 (share creation) | §12.2 `POST /shares`; §10.2 model |
| FR-40…FR-43 (share link) | §7.3 fragment; ADR-14 nanoid; §9.4 uniform 404 |
| FR-44…FR-50 (recipient access) | §12.3; §13.2; §10.5 |
| FR-51…FR-54 (retrieval) | §11.2 presigned GET; §12.3 authorize |
| FR-55…FR-59 (decryption) | §7.4 integrity gate; §8.6 abort handling |
| FR-60…FR-66 (extraction, download) | §8.6 sink strategy and archive listing |
| FR-67…FR-70 (revocation) | §13.3; §10.4 |
| FR-71…FR-74 (expiration) | §14.1; §10.5 runtime predicate |
| FR-75…FR-79 (usage limits) | §10.5 atomic update; nullable `maxUses` |
| FR-80…FR-81 (analytics) | §12.6; `ShareAccess` model |
| FR-82…FR-91 (subscriptions) | §15 |

### 25.3 SRS Constraint Closure

| Constraint | Status |
|---|---|
| SC-01 Browser dependency | Accepted; §8.6 fallbacks |
| SC-02 Browser memory | **Bounded at ~55 MiB** regardless of file size (§20.1) |
| SC-03 No folder upload | §8.8 validation; no `webkitdirectory` attribute exists in the codebase |
| SC-04 R2 limits | §11.4, §11.5, §24 storage alerting |
| SC-05 No server plaintext | §6.1, §9.5 — structurally enforced by a 64 KB JSON cap |
| **SC-06 Key delivery — mandatory decision** | **CLOSED: §7.2, §7.3, §7.5** |
| SC-07 Network dependency | §19 resume via multipart parts and `grantToken` |
| SC-08 Subscription limits | §15.2, §12.2 |
| SC-09…SC-11 Provider dependencies | §19.2 failure matrix; health checks |

---

## 26. Appendices

### Appendix A — Environment Variables

**API (`apps/api`)**

```
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=<32+ random bytes>
BETTER_AUTH_URL=<API_ORIGIN>
WEB_ORIGIN=<WEB_ORIGIN>

R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=obscura-objects
R2_ENDPOINT=https://<account>.r2.cloudflarestorage.com

STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_PRO=price_...
STRIPE_PRICE_ULTRA=price_...

BREVO_API_KEY=...
BREVO_SENDER_EMAIL=<sender-email>
NODE_ENV=production
PORT=4000
```

**Web (`apps/web`)**

```
NEXT_PUBLIC_API_URL=<API_ORIGIN>
NEXT_PUBLIC_APP_URL=<WEB_ORIGIN>
```

All are validated by a Zod schema at boot. A missing or malformed variable stops the process with a named error rather than failing at first use.

### Appendix B — Shared Constants

```js
// packages/shared/src/crypto-consts.js
export const OBJECT_MAGIC        = new Uint8Array([0x4f,0x42,0x53,0x43]); // "OBSC"
export const OBJECT_VERSION      = 1;
export const CHUNK_SIZE          = 1 << 20;        // 1 MiB plaintext
export const CHUNK_OVERHEAD      = 17;             // secretstream ABYTES
export const HEADER_SIZE         = 8 + 24;         // preamble + stream header
export const PART_SIZE           = 16 * (1 << 20); // R2 multipart, uniform
export const PART_SIZE_LOW_MEM   = 8  * (1 << 20);
export const UPLOAD_CONCURRENCY  = 3;
export const LINK_SECRET_BYTES   = 32;
export const CEK_BYTES           = 32;
export const KDF_SALT_BYTES      = 16;
export const ARGON2_OPSLIMIT     = 3;
export const ARGON2_MEMLIMIT     = 64 * (1 << 20);
export const BLOB_FALLBACK_MAX   = 150 * (1 << 20);
export const MAX_FILES_PER_SHARE = 500;
```

### Appendix C — Pre-Launch Security Checklist

- [ ] R2 bucket has no public access and no public dev URL enabled
- [ ] R2 CORS exposes `ETag`
- [ ] All presigned URL TTLs ≤ 60 minutes
- [ ] CSP deployed and verified on `/s/*` with no third-party origins
- [ ] pino redaction list covers every secret field name
- [ ] `express.json` limit is 64 KB
- [ ] Session cookies are host-only with `HttpOnly`, `Secure`, and `SameSite=None`; API CORS allows only `WEB_ORIGIN` with credentials
- [ ] State-changing cross-origin API requests reject an absent or non-matching `Origin` header
- [ ] HSTS enabled with preload
- [ ] No `fileName` column exists in the schema (grep the migration history)
- [ ] Swagger UI disabled or authenticated in production
- [ ] Database backups enabled and a restore rehearsed once
- [ ] Security page publishes the honest ZK limitation

### Appendix D — Definition of Done (per SRS §82)

A build ships when a single uninterrupted run passes:

1. Register → verify email → log in
2. Select 3 files including one > 100 MB; folder selection is impossible
3. Configure 6-hour expiry, 2 uses, password on
4. Watch one fused progress bar to completion; copy the link
5. In a clean browser profile, open the link, enter the password, download, and verify byte-identical files with original names
6. Second download succeeds; third is refused with `SHARE_USAGE_EXHAUSTED`
7. A different share is revoked and immediately refuses access
8. An expired share refuses access and its R2 object is gone within 15 minutes
9. Network inspection confirms no plaintext and no fragment ever left the browser
10. A tampered object fails decryption and saves nothing

---

## Closing Statement

Obscura's architecture concentrates every hard problem into a **single Web Worker** that zips, encrypts, uploads, downloads, decrypts, and extracts — and delegates literally everything else to managed services and mature libraries. The backend is a metadata and authorization service that never sees a file byte; the database holds no filenames and no usable key material; the storage bucket holds opaque blobs behind short-lived signatures; and the lifecycle is enforced by one atomic SQL statement and a handful of idempotent jobs.

> **Protect it before it leaves the device, transfer only ciphertext, decrypt only on the recipient's device, control how long it lives, and delete it when it is done.**
