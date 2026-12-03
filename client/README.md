# Obscura Client

The frontend for Obscura, a zero-knowledge, end-to-end encrypted temporary file sharing platform. Built with Next.js 16 (App Router), React 19, Tailwind CSS 4, and client-side cryptography via libsodium. Files are encrypted in the browser before they ever reach the server, and the decryption key lives only in the URL fragment shared with the recipient.

Live application: https://obscura-share.vercel.app

## At a Glance

- **Two surfaces**: a public marketing site and an authenticated dashboard for senders.
- **Three routing trees**: marketing under `app/(root)/`, authenticated under `app/dashboard/`, public recipient under `app/s/[shareId]/`.
- **Zero-knowledge encryption**: XChaCha20-Poly1305 in `secretstream` mode, with a worker-based decrypt path and a fragment-only key transport.
- **Three-layer auth**: edge middleware (`proxy.js`), client guards (`AuthGuard` / `GuestGuard`), and SWR key gating.
- **Single design token surface**: a six-color CSS-variable palette exposed to Tailwind 4 and to Sonner.
- **Single form library**, **single data-fetching library**, **single state primitive** (SWR) — everything else is a leaf module in `lib/`.

## Quickstart

```bash
pnpm install
cp .env.example .env       # adjust if you run the backend elsewhere
pnpm dev
```

The dev server runs at `http://localhost:3000`. Full local-development instructions and a description of every script live in [Local Development](#local-development). Environment variable semantics are documented in [Environment Variables](#environment-variables).

## Table of Contents

1. [Overview](#overview)
2. [System Design](#system-design)
3. [Tech Stack](#tech-stack)
4. [Project Structure](#project-structure)
5. [Routing Model](#routing-model)
6. [Architectural Decisions](#architectural-decisions)
7. [Authentication and Authorization](#authentication-and-authorization)
8. [Zero-Knowledge Encryption Pipeline](#zero-knowledge-encryption-pipeline)
9. [Design System](#design-system)
10. [Data Fetching and State](#data-fetching-and-state)
11. [Environment Variables](#environment-variables)
12. [Local Development](#local-development)
13. [Build and Deployment](#build-and-deployment)
14. [SEO and Discoverability](#seo-and-discoverability)
15. [Code Quality and Conventions](#code-quality-and-conventions)
16. [Recap](#recap)

---

## Overview

Obscura exists to make private file transfer disappear after it is done. The product targets two distinct user types:

- **Senders** (account required): upload one or more files, set expiration and usage caps, receive a single shareable link that embeds the decryption key in its URL fragment, and can later revoke the share from a dashboard.
- **Recipients** (no account required): open a link of the form `/s/<shareId>#<base64Key>`, watch the encrypted payload stream in, decrypt it in a Web Worker using a key that was never transmitted to the server, and download the original files.

The server only ever stores opaque ciphertext, signed multipart upload URLs, share metadata (status, usage counters, expiry), and subscription state. It never sees plaintext, and it never sees the decryption key.

The frontend is a single Next.js application that renders the public marketing surface, the authenticated dashboard, and the recipient decryption flow.

---

## System Design

The diagrams below capture the system as a whole: how the client is layered, how requests move through it, and how the zero-knowledge guarantee is preserved at the boundary with the server.

### High-level component map

The client is a single Next.js application composed of three routing trees, a shared infrastructure layer, and a set of pure utility modules. Pure modules in `lib/` never depend on `components/`; components compose utilities; pages compose components.

```mermaid
graph TB
    subgraph Client["Next.js Application (client/)"]
        direction TB

        subgraph RoutingTrees["Three routing trees"]
            Marketing["app/(root)/<br/>Marketing site"]
            Dashboard["app/dashboard/<br/>Sender console"]
            Recipient["app/s/[shareId]/<br/>Recipient decrypt"]
        end

        subgraph EdgeLayer["Edge layer"]
            Proxy["proxy.js<br/>(middleware)"]
        end

        subgraph ClientGuards["Client guards"]
            AuthGuard["AuthGuard"]
            GuestGuard["GuestGuard"]
        end

        subgraph Providers["Root providers (app/layout.jsx)"]
            SWRProv["SWRProvider"]
            Toaster["Sonner Toaster"]
        end

        subgraph Components["Feature components"]
            Dashboard1["Dashboard: Shell, Sidebar, Overview, Settings, Shared"]
            Share1["Share: ShareForm, useEncryptShare, FileDropzone"]
            Download1["Download: useDownloadShare, Web Worker"]
            Layout1["Layouts: Banner, Features, Pricing, FAQ, Navbar, Footer"]
            Auth1["Auth: SignInForm, SignUpForm, ResetPasswordForm, VerifyEmailInner"]
        end

        subgraph Lib["lib/ (pure modules)"]
            direction TB
            LibNet["api + auth-client + shares + subscriptions + user"]
            LibCrypto["crypto/keys + crypto/format + crypto/sodium"]
            LibPipe["pipeline/main + pipeline/client + pipeline/worker"]
            LibDnld["download/index + download/worker + download/useDownloadShare"]
            LibHooks["useIsClient + useTier + useEditableField"]
            LibUtil["format + formatError + time + text + redirect + signOut + fieldClasses + env + passwordStrength"]
        end

        subgraph Worker["Web Worker (module)"]
            Worker1["lib/download/worker.js<br/>stream to libsodium to fflate.Unzip"]
        end
    end

    subgraph External["External services"]
        Backend["Backend API<br/>/api/v1 and /api/auth"]
        Storage["Object storage<br/>presigned multipart"]
    end

    Proxy -->|get-session probe| Backend
    Marketing --> Layout1
    Dashboard --> AuthGuard
    Dashboard --> Dashboard1
    Dashboard --> Share1
    Recipient --> Download1
    Auth1 --> GuestGuard

    Dashboard1 --> LibHooks
    Dashboard1 --> LibNet
    Share1 --> LibCrypto
    Share1 --> LibPipe
    Share1 --> LibNet
    Download1 --> LibDnld
    Download1 --> LibCrypto
    LibDnld -->|spawns| Worker
    Worker1 --> LibCrypto
    Worker1 --> Storage

    LibNet --> Backend
    LibNet --> Storage

    SWRProv -. global fetcher .-> LibNet
    Toaster -. toasts .-> Components

    classDef pure fill:#1d1b2c,stroke:#f2ae70,stroke-width:1px,color:#ffffff
    classDef ui fill:#303047,stroke:#b9b7d0,stroke-width:1px,color:#ffffff
    classDef ext fill:#171625,stroke:#f2ae70,stroke-width:1px,color:#f2ae70
    class LibNet,LibCrypto,LibPipe,LibDnld,LibHooks,LibUtil,Worker1 pure
    class Dashboard1,Share1,Download1,Layout1,Auth1,AuthGuard,GuestGuard,SWRProv,Toaster,Proxy ui
    class Backend,Storage ext
```

### Request lifecycle for an authenticated page

A request for `/dashboard/*` traverses three independent layers before any React component renders. Each layer catches what the previous cannot, and the SWR key-gating step ensures that even a stale tab cannot accidentally hit a protected endpoint.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser
    participant Edge as Edge proxy.js
    participant BE as Backend auth
    participant Next as Next.js layout
    participant Guard as AuthGuard
    participant SWR as SWRConfig
    participant API as axios api
    participant Page as OverviewClient

    User->>Browser: Navigate to /dashboard/shared
    Browser->>Edge: HTTP request with cookies
    Edge->>BE: GET /api/auth/get-session
    BE-->>Edge: 200 with user or 401
    alt No session
        Edge-->>Browser: 302 to /login with redirectTo
    else Unverified
        Edge-->>Browser: 302 to /verify-email
    else Verified
        Edge->>Next: pass-through
        Next->>Guard: render children
        Guard->>SWR: useSession is pending
        SWR-->>Guard: session data resolved
        alt Anonymous after hydration
            Guard-->>Browser: router.replace to /login
        else Unverified
            Guard-->>Browser: router.replace to /verify-email
        else Verified
            Guard->>Page: render
            Page->>SWR: useSWR /api/v1/shares with fetcher
            Note over Page,SWR: key is gated on session.user
            SWR->>API: GET /api/v1/shares
            API->>BE: proxy via /api rewrite
            BE-->>API: 200 with shares array
            API-->>SWR: envelope unwrapped
            SWR-->>Page: data and isLoading false
            Page-->>User: render dashboard
        end
    end
```

### Sender: encryption + multipart upload pipeline

The sender flow is a strict pipeline of pure stages, each producing a value the next stage consumes. The pipeline never sees a `File` it did not itself read, and the network layer never sees plaintext.

```mermaid
flowchart LR
    subgraph User["User actions"]
        Pick["Pick files<br/>(FileDropzone)"]
        Configure["Configure uses, expiry<br/>(react-hook-form)"]
        Submit["Click Encrypt & Upload"]
    end

    subgraph Hook["useEncryptShare"]
        Imp["Dynamic import: keys.js, pipeline/client.js, shares.js, env.js"]
        Gen["generateCEK - crypto_secretbox_keygen - 32 random bytes"]
        Pipe["createPipeline with wrap, onProgress, onPart, onDone"]
    end

    subgraph Stage1["Stage 1: Initiate"]
        Init["POST /api/v1/shares<br/>fileCount + expectedSize + expiryHours + maxUses"]
        InitResp["shareId + partUrls"]
    end

    subgraph Stage2["Stage 2: Encrypt + zip on main thread"]
        Read["Stream file(s) in 1 MiB plaintext chunks"]
        Zip["fflate Zip / ZipPassThrough - only if files.length > 1"]
        Enc["secretstream_xchacha20poly1305_push - 1 MiB + 17 bytes per chunk"]
        Part["Slice ciphertext into 16 MiB parts - onPart callback"]
    end

    subgraph Stage3["Stage 3: Multipart upload with 3x backoff"]
        PUT1["PUT part 1"]
        PUT2["PUT part 2"]
        PUTn["PUT part N"]
        Retry["Retry up to 3 times: 1s, 3s, 9s"]
        Etag["Capture ETag header"]
    end

    subgraph Stage4["Stage 4: Complete"]
        Comp["POST /api/v1/shares/:id/complete<br/>parts list with PartNumber and ETag"]
    end

    subgraph Stage5["Stage 5: Build link"]
        B64["encodeCEK - base64url URLSAFE_NO_PADDING"]
        Link["shareUrl = APP_BASE_URL + /s/ + shareId + # + cek"]
        Ready["phase = ready - ready card with securedRef guard"]
    end

    Pick --> Configure --> Submit
    Submit --> Imp
    Imp --> Gen --> Pipe
    Pipe --> Read
    Read --> Zip --> Enc --> Part
    Part -. all parts ready .-> Init
    Init --> InitResp
    InitResp --> PUT1
    Part -. onPart blob .-> PUT1
    PUT1 --> Retry
    Retry -->|on success| Etag
    Retry -. on failure x3 .-> Ready
    Etag --> PUT2
    PUT2 --> PUTn
    PUTn --> Comp
    Comp --> B64 --> Link --> Ready

    classDef crypto fill:#1d1b2c,stroke:#f2ae70,stroke-width:2px,color:#ffffff
    classDef network fill:#303047,stroke:#b9b7d0,stroke-width:1px,color:#ffffff
    classDef user fill:#171625,stroke:#f2ae70,stroke-dasharray:3 3,color:#f2ae70
    class Gen,Enc,B64,Link crypto
    class Init,InitResp,PUT1,PUT2,PUTn,Retry,Etag,Comp network
    class Pick,Configure,Submit,Ready user
```

### Recipient: streaming decryption in a Web Worker

Decryption is offloaded to a module Web Worker so the main thread stays responsive. The CEK is transferred, not copied. The worker validates the object header, then drains the stream with throttled progress. The main thread only sees the final file bytes.

```mermaid
sequenceDiagram
    autonumber
    actor Recipient
    participant Page as Page app/s/shareId
    participant API as publicApi
    participant BE as Backend
    participant Hook as useDownloadShare
    participant Worker as Web Worker
    participant Sod as libsodium
    participant Zip as fflate

    Recipient->>Page: Open /s/shareId with fragment b64key
    Page->>Page: readCekFromHash and useIsClient gate
    alt Missing fragment
        Page-->>Recipient: Missing decryption key screen
    else
        Page->>API: GET /api/v1/public/shares/shareId
        API->>BE: metadata request
        BE-->>API: fileCount + objectSize + expiresAt + remainingUses + grantToken
        API-->>Page: meta
        Page-->>Recipient: Render Decrypt button
        Recipient->>Page: Click Decrypt
        Page->>API: POST /api/v1/public/shares/shareId/download
        API->>BE: consume a use
        BE-->>API: downloadUrl + remainingUses
        API-->>Page: accessData
        Page->>Page: decodeCEK to 32-byte Uint8Array
        Page->>Hook: download with url + cekBytes + fileName + fileCount
        Hook->>Worker: spawn new Worker module, postMessage start with cekBuffer transfer
        Hook-->>Page: status = fetching
        Worker->>BE: GET downloadUrl streaming
        BE-->>Worker: 200 application/octet-stream
        Worker->>Worker: read OBJECT_HEADER_SIZE bytes
        Worker->>Worker: validate MAGIC, version, chunkSizeLog2
        Worker->>Sod: crypto_secretstream_xchacha20poly1305_init_pull
        loop Per 1 MiB ciphertext chunk
            Worker->>Sod: _pull cipher null
            Sod-->>Worker: plaintext chunk
            alt Wrapped container
                Worker->>Zip: Unzip.push chunk
                Zip-->>Worker: file.ondata chunks
            end
            Worker-->>Hook: file, fileChunk, fileEnd transferred
            Worker-->>Hook: progress throttled 100ms
            Hook-->>Page: bytesProcessed and totalBytes via rAF
        end
        Worker->>Zip: Unzip.push empty, final=true
        Hook->>Hook: Assemble Blob per file on fileEnd
        Worker-->>Hook: done
        Hook->>Worker: terminate
        Hook-->>Page: status = ready, result is files
        Page-->>Recipient: Render download list
    end
```

### Container format on the wire

The encrypted object is a self-describing byte stream. The header is parsed once; the body is a sequence of fixed-size ciphertext chunks whose order and content are enforced by libsodium's secretstream AEAD.

```mermaid
flowchart TB
    subgraph Header["Object header - 32 bytes parsed once"]
        direction LR
        M["OBSC<br/>4 bytes<br/>identifies container"]
        V["ver<br/>1 byte<br/>0x02 current"]
        F["flags<br/>1 byte<br/>WRAPPED=0x01"]
        C["chunkSizeLog2<br/>1 byte<br/>20"]
        R["rsv<br/>1 byte"]
        S["secretstream header<br/>24 bytes"]
        M --> V --> F --> C --> R --> S
    end

    subgraph Body["Ciphertext body - N chunks each 1 MiB + 17 bytes"]
        direction TB
        C1["chunk 1 - 1 MiB + 17 bytes"]
        C2["chunk 2 - 1 MiB + 17 bytes"]
        C3["..."]
        CN["chunk N - 1 MiB + 17 bytes"]
        C1 --> C2 --> C3 --> CN
    end

    S --> C1

    classDef headerNode fill:#1d1b2c,stroke:#f2ae70,stroke-width:1px,color:#ffffff
    classDef bodyNode fill:#303047,stroke:#b9b7d0,stroke-width:1px,color:#ffffff
    class M,V,F,C,R,S headerNode
    class C1,C2,C3,CN bodyNode
```

### Data flow: how a request becomes a render

Every authenticated render goes through the same three layers. The first layer issues HTTP, the second layer translates the response into a normalized value, the third layer renders.

```mermaid
flowchart LR
    Comp["Component - e.g. OverviewClient"]
    SWR["SWR hook - useSWR with key and fetcher"]
    Fetcher["fetcher - api.get then r.data"]
    Axios["axios instance - withCredentials true"]
    Inter["Response interceptor - unwrap envelope or normalize error"]
    Rewrite["Next.js rewrite - /api/:path* to API_PROXY_TARGET"]
    Backend["Backend"]

    Comp -->|key + fetcher| SWR
    SWR --> Fetcher
    Fetcher --> Axios
    Axios --> Inter
    Inter --> Rewrite
    Rewrite --> Backend
    Backend -. 200 with data .-> Inter
    Inter -. data .-> Fetcher
    Fetcher -. SWR cache .-> SWR
    SWR -. data + isLoading .-> Comp

    classDef client fill:#1d1b2c,stroke:#f2ae70,stroke-width:1px,color:#ffffff
    classDef edge fill:#303047,stroke:#b9b7d0,stroke-width:1px,color:#ffffff
    class Comp,SWR,Fetcher client
    class Axios,Inter,Rewrite,Backend edge
```

### Three-layer authentication model

Each layer catches a different failure mode: the edge layer stops cold requests, the client layer stops stale tabs and post-hydration races, and the data layer stops accidental protected fetches. Any one of them, alone, is insufficient.

```mermaid
graph TB
    Req["Incoming request"]
    L1["Layer 1: Edge proxy.js<br/>cookies-based session probe<br/>redirect for dashboard, login, signup, reset-password<br/>bypass api/auth and api/v1"]
    L2["Layer 2: Client guards<br/>AuthGuard: anonymous to /login<br/>AuthGuard: unverified to /verify-email<br/>GuestGuard: signed-in to /dashboard<br/>FullPageLoader during SWR pending"]
    L3["Layer 3: SWR key gating<br/>/api/v1/shares gated on session.user<br/>useTier gated on session.user<br/>protected keys become null when anonymous"]
    Render["Render allowed surface"]
    San["sanitizeRedirect<br/>must start with slash<br/>reject // and /backslash<br/>used by login and verify-email"]

    Req --> L1 --> L2 --> L3 --> Render
    L1 -. uses .-> San
    L2 -. uses .-> San

    classDef layer fill:#1d1b2c,stroke:#f2ae70,stroke-width:1px,color:#ffffff
    classDef defense fill:#303047,stroke:#b9b7d0,stroke-width:1px,color:#ffffff
    class L1,L2,L3,Render layer
    class San defense
```

### Subscription tier and quota flow

Tier limits are read once from the backend, cached for a minute, and fanned out to every tier-sensitive surface via the `useTier` hook. A plan fallback prevents tier-sensitive UI from ever rendering an undefined state.

```mermaid
flowchart TB
    SWR["useSWR /api/v1/subscriptions/tier getMyTier"]
    Fallback["FALLBACK constant - FREE plan limits"]
    Hook["useTier returns tier, isPro, maxShareSize, maxActiveShares, maxExpiryHours"]
    S1["OverviewClient - KPI tile, capacity bar, upgrade banner"]
    S2["ShareForm - max total bytes and max expiry hours"]
    S3["SettingsClient - plan card, plan table, usage limits"]
    S4["FileDropzone - rejects overflow over maxShareSize"]
    Mut["Checkout and Portal - createCheckoutSession, createPortalSession"]

    SWR -->|data| Hook
    Fallback -. undefined fallback .-> Hook
    Hook --> S1
    Hook --> S2
    Hook --> S3
    S2 --> S4
    S1 --> Mut
    S3 --> Mut
    Mut -. success triggers mutate .-> SWR

    classDef fetch fill:#1d1b2c,stroke:#f2ae70,stroke-width:2px,color:#ffffff
    classDef surface fill:#303047,stroke:#b9b7d0,stroke-width:1px,color:#ffffff
    class SWR,Fallback,Hook fetch
    class S1,S2,S3,S4,Mut surface
```

### Module dependency rules

The `lib/` modules form a directed acyclic graph. Pure modules never import from `components/`; feature components compose pure modules; pages compose feature components. This is enforced by convention, not by tooling.

```mermaid
graph LR
    subgraph Pure["lib/ - pure, no React, no DOM"]
        direction TB
        a0["env"]
        a1["api + auth-client + shares + subscriptions + user"]
        a2["crypto/keys + crypto/format + crypto/sodium"]
        a3["pipeline/main + pipeline/client + pipeline/worker"]
        a4["download/index + download/useDownloadShare"]
        a5["useIsClient + useTier + useEditableField"]
        a6["format + formatError + time + text + redirect + signOut + fieldClasses + passwordStrength"]
    end

    subgraph Comp["components/ - React"]
        direction TB
        c1["ui/ - Card + Modal + PasswordInput + Spinner + Logo"]
        c2["auth/ - AuthGuard + GuestGuard"]
        c3["providers/ - SWRProvider"]
        c4["dashboard/ - Shell + Sidebar + Overview + Settings + Shared + MobileNav"]
        c5["share/ - ShareForm + useEncryptShare + FileDropzone"]
        c6["layouts/ - Banner + Features + Pricing + FAQ + Navbar + Footer"]
    end

    subgraph Pages["app/ - routes"]
        direction TB
        p1["(root) + login + signup + reset-password + verify-email"]
        p2["dashboard/*"]
        p3["s/[shareId]"]
    end

    a0 --> a1
    a1 --> a2
    a1 --> a3
    a2 --> a3
    a3 --> a4
    a4 --> a2
    a5 --> a1
    a6 --> a1

    c3 --> a1
    c4 --> a5
    c4 --> a6
    c4 --> a1
    c5 --> a2
    c5 --> a3
    c5 --> a1
    c5 --> a5
    c5 --> a6
    c2 --> a1
    c6 --> c1

    p1 --> c2
    p1 --> c6
    p2 --> c2
    p2 --> c3
    p2 --> c4
    p2 --> c5
    p3 --> a2
    p3 --> a4
    p3 --> a6

    classDef pure fill:#1d1b2c,stroke:#f2ae70,stroke-width:1px,color:#ffffff
    classDef ui fill:#303047,stroke:#b9b7d0,stroke-width:1px,color:#ffffff
    classDef page fill:#171625,stroke:#f2ae70,stroke-width:1px,color:#f2ae70
    class a0,a1,a2,a3,a4,a5,a6 pure
    class c1,c2,c3,c4,c5,c6 ui
    class p1,p2,p3 page
```

---

## Tech Stack

| Layer             | Choice                    | Version |
| ----------------- | ------------------------- | ------- |
| Framework         | Next.js (App Router)      | 16.3.5  |
| UI runtime        | React, React DOM          | 19.3.0  |
| Styling           | Tailwind CSS 4 (`@theme`) | 4.3.3   |
| Data fetching     | SWR                       | 2.5.1   |
| Forms             | react-hook-form           | 7.88.0  |
| HTTP              | axios                     | 1.20.0  |
| Authentication    | better-auth               | 1.7.5   |
| Cryptography      | libsodium-wrappers-sumo   | 0.8.4   |
| Streamed zip      | fflate                    | 0.8.3   |
| Icons             | lucide-react              | 1.47.0  |
| Toasts            | sonner                    | 2.0.8   |
| Globe             | cobe                      | 2.0.1   |
| Charts (reserved) | recharts                  | 3.10.1  |
| Lint (core)       | eslint                    | 9.39.5  |
| Lint (Next rules) | eslint-config-next        | 16.3.5  |
| Lint (Prettier)   | eslint-config-prettier    | 10.1.8  |
| Formatter         | Prettier                  | 3.9.6   |
| Package manager   | pnpm                      | 12.8.1  |

`recharts` ships in `dependencies` for upcoming dashboard charts but is not yet imported anywhere. The Tailwind PostCSS plugin is `@tailwindcss/postcss` 4.3.3, listed as a devDependency.

Native module resolution is controlled by `pnpm-workspace.yaml` with `sharp: false` and `unrs-resolver: false` to avoid native-build noise in CI.

---

## Project Structure

```
client/
├── app/                          Next.js App Router entry
│   ├── (root)/                   Route group for the marketing site
│   │   ├── layout.jsx            Landing SEO + structured data
│   │   └── page.jsx              Homepage composition
│   ├── dashboard/                Authenticated dashboard
│   │   ├── layout.jsx            AuthGuard + sidebar shell
│   │   ├── page.jsx              Overview
│   │   ├── settings/page.jsx     Profile, password, subscription, delete
│   │   ├── share/page.jsx        Create new share (LazyShareForm)
│   │   └── shared/page.jsx       Past shares list with revoke
│   ├── login/                    Sign-in with forgot-password modal
│   ├── signup/                   Sign-up with password strength meter
│   ├── reset-password/           Token-based password reset
│   ├── verify-email/             Verification link handler
│   ├── s/[shareId]/              Public recipient decryption page
│   ├── layout.jsx                Root layout (fonts, providers, toaster)
│   ├── globals.css               Theme tokens, scrollbars, sonner styles
│   ├── error.jsx                 Global error boundary
│   ├── not-found.jsx             404 page
│   ├── icon.svg                  Favicon source
│   ├── StructuredData.jsx        JSON-LD injector
│   ├── sitemap.js                Sitemap generator
│   ├── landing-seo.js            Landing metadata + JSON-LD
│   ├── login-seo.js              Login metadata + JSON-LD
│   └── signup-seo.js             Signup metadata + JSON-LD
│
├── components/
│   ├── auth/                     AuthGuard, GuestGuard
│   ├── billing/                  Reserved for future billing surfaces
│   ├── dashboard/                Shell, sidebar, header, mobile nav, overview, settings
│   ├── layouts/                  Marketing sections
│   ├── providers/                SWRProvider
│   ├── share/                    FileDropzone, ShareForm, encryption hook, skeleton
│   └── ui/                       Card, Modal, PasswordInput, Spinner, Logo, etc.
│
├── lib/                          Pure modules and client utilities
│   ├── api.js                    axios instances, envelope unwrapping, putBlob
│   ├── auth-client.js            better-auth React client
│   ├── env.js                    API_BASE_URL, APP_BASE_URL
│   ├── fieldClasses.js           Tailwind class strings for form fields
│   ├── format.js                 formatBytes, formatDuration, formatHours
│   ├── formatError.js            Server message humanizer + error wrapper
│   ├── passwordStrength.js       Rules, evaluator, validators
│   ├── redirect.js               sanitizeRedirect
│   ├── shares.js                 initiateShare, completeShare, revokeShare
│   ├── signOut.js                performSignOut wrapper
│   ├── subscriptions.js          getMyTier, checkout, portal
│   ├── text.js                   getInitials
│   ├── time.js                   formatRelativeTime, formatRelativePhrase
│   ├── useEditableField.js       Inline-edit hook around react-hook-form
│   ├── useIsClient.js            useSyncExternalStore hydration flag
│   ├── user.js                   updateMe, deleteMe
│   ├── useTier.js                SWR-backed subscription limits
│   ├── crypto/                   sodium loader, CEK helpers, format constants
│   ├── download/                 Recipient worker, useDownloadShare, public share API
│   └── pipeline/                 Streaming encryption pipeline
│
├── public/
│   ├── favicon.ico
│   ├── robots.txt
│   ├── icons/                    icon.svg, icon.png, icon.ico
│   └── images/                   desktop-preview + og-image variants
│
├── proxy.js                      Edge middleware for auth gating
├── next.config.js                Image optimization, API rewrites, package import tweaks
├── eslint.config.mjs             Flat config with Next + Prettier
├── postcss.config.mjs            Tailwind 4 PostCSS plugin
├── next-env.d.js                 Next.js generated ambient types
├── .prettierrc / .prettierignore
├── AGENTS.md / CLAUDE.md         Generated agent rules (do not edit)
└── package.json
```

---

## Routing Model

| Path                  | Type             | Guard                                               | Notes                                                                                                                            |
| --------------------- | ---------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `/`                   | Public marketing | None                                                | Renders banner, features, how-to-use, pricing, faq, CTA, footer. JSON-LD `WebApplication` injected from `app/(root)/layout.jsx`. |
| `/login`              | Auth form        | `GuestGuard`                                        | Sign-in form, forgot-password modal, also serves as a `redirectTo` target from `proxy.js`.                                       |
| `/signup`             | Auth form        | `GuestGuard`                                        | Sign-up with password strength meter and confirm field.                                                                          |
| `/reset-password`     | Auth form        | `GuestGuard`                                        | Reads `?token=...` from the URL, requires strong password, calls `resetPassword`.                                                |
| `/verify-email`       | Auth form        | None                                                | Calls `authClient.verifyEmail` on mount when `?token` is present, supports resend, supports sign out.                            |
| `/dashboard`          | Authed           | `AuthGuard` + `index: false`                        | KPI grid, capacity card, recent shares table, upgrade banner.                                                                    |
| `/dashboard/share`    | Authed           | `AuthGuard` + `index: false`                        | Hosts the lazy `ShareForm`.                                                                                                      |
| `/dashboard/shared`   | Authed           | `AuthGuard` + `index: false`                        | Lists past shares, supports revoke.                                                                                              |
| `/dashboard/settings` | Authed           | `AuthGuard` + `index: false`                        | Tabbed (general, subscription) via `?tab=`.                                                                                      |
| `/s/[shareId]`        | Public           | None (but `index: false`, `noarchive`, `nosnippet`) | Recipient decryption. Reads `#<CEK>` from the URL fragment.                                                                      |
| `*` (other)           | Public           | None                                                | Falls through to `app/not-found.jsx`.                                                                                            |

The metadata blocks for `/login`, `/signup`, `/reset-password`, `/verify-email`, and `/s/[shareId]` all set `robots: { index: false, follow: false, nocache: true }` to keep private and ephemeral surfaces out of search indexes. The dashboard adds `noimageindex` to prevent screenshots in results.

---

## Architectural Decisions

This section is the single source of truth for the "why" behind the codebase. It is organized by concern and every entry names the file that implements the decision.

### Routing and layout

- **Route groups are used sparingly, not as a layout boundary.** Only the landing surface lives under `app/(root)/`, because the route group hides the `(`root`)` segment from the URL while letting the homepage inherit a landing-only SEO + JSON-LD layout. Auth, dashboard, verify, reset, and recipient pages stay as explicit segments so their URLs and `robots` settings are predictable and reviewable. Files: `app/(root)/layout.jsx`, plus the explicit segments in `app/login/`, `app/signup/`, `app/reset-password/`, `app/verify-email/`, `app/dashboard/`, and `app/s/[shareId]/`.
- **No marketing layout beyond the root.** The root `app/layout.jsx` is the only layout that mounts `SWRProvider` and the Sonner toaster, so every page inherits them without a per-segment wrapper. File: `app/layout.jsx`.
- **Title template at the root, overrides per page.** `metadata.title = { default: 'Obscura | ...', template: '%s' }` in `app/layout.jsx` keeps every page title prefixed with the brand by default, while per-page `metadata.title` strings ride the template. Files: `app/layout.jsx`, `app/landing-seo.js`, `app/login-seo.js`, `app/signup-seo.js`.
- **Per-page `robots: { index: false, follow: false, nocache: true }`** for `/login`, `/signup`, `/reset-password`, `/verify-email`, and `/s/[shareId]`. The dashboard adds `noimageindex`. The recipient page adds `noarchive` and `nosnippet`. This keeps private and ephemeral surfaces out of search indexes without hiding the marketing site. Files: each route's `layout.jsx`.

### Authentication and authorization

- **Three independent layers, each catching what the previous cannot.**
    1. `proxy.js` (edge middleware) issues a `fetch` to `${API_BASE_URL}/api/auth/get-session` with the request's cookies, treats any non-2xx as anonymous, and redirects at the navigation layer. Its matcher is `['/dashboard/:path*', '/login', '/signup', '/reset-password']` and it explicitly bypasses `api/auth` and `api/v1` so it never doubles as an auth proxy. File: `proxy.js`.
    2. `AuthGuard` and `GuestGuard` run after hydration. `AuthGuard` redirects anonymous users with `?redirectTo=<originalPath>` and unverified users to `/verify-email`. `GuestGuard` redirects signed-in users to `/dashboard` (or `/verify-email` if unverified). Both render `FullPageLoader` while SWR is pending to avoid a flash of unauthenticated content. Files: `components/auth/AuthGuard.jsx`, `components/auth/GuestGuard.jsx`.
    3. SWR keys for protected data are gated on `session?.user` (`/api/v1/shares`, `/api/v1/subscriptions/tier`, etc.), so a stale tab that loses its session cannot accidentally hit authenticated endpoints. Files: `components/dashboard/OverviewClient.jsx`, `app/dashboard/shared/page.jsx`, `lib/useTier.js`.
- **Open-redirect defense on `redirectTo`.** `sanitizeRedirect` rejects values that do not start with `/`, that start with `//` (protocol-relative), or that start with `/\` (backslash smuggling). The login and verify-email pages are the only consumers today. File: `lib/redirect.js`.
- **Sign-out is wrapped, not inlined.** `performSignOut` calls `better-auth`'s `signOut`, captures the error, and returns `{ error }` instead of throwing. Three call sites use it: `app/verify-email/page.jsx`, `components/dashboard/SettingsClient.jsx` (session card and delete card). File: `lib/signOut.js`.
- **Session source is the better-auth React client.** `authClient` is built once in `lib/auth-client.js` with `credentials: 'include'`, then `signIn`, `signUp`, `signOut`, `useSession`, and `resetPassword` are re-exported so the rest of the codebase imports a flat surface. File: `lib/auth-client.js`.

### Encryption and zero-knowledge guarantees

- **Cipher choice: XChaCha20-Poly1305 in `secretstream` mode.** XChaCha20's extended nonce removes nonce-reuse risk for a per-share key, Poly1305 provides AEAD on every chunk, and `secretstream` (vs one-shot `secretbox`) lets the pipeline stream plaintext through 1 MiB chunks without materializing the full file. Files: `lib/crypto/keys.js`, `lib/crypto/format.js`, `lib/pipeline/main.js`.
- **Container format with a magic header and a version byte.** `OBSC` (4 bytes) + `version` (1 byte, currently `0x02`) + `flags` (1 byte, `WRAPPED = 0x01` indicates zip container) + `chunkSizeLog2` (1 byte) + reserved (1 byte) + 24-byte secretstream header. The download worker accepts legacy `0x01` (which was always wrapped) for backwards compatibility, but new uploads always write `0x02` with the `WRAPPED` flag. Files: `lib/crypto/format.js`, `lib/download/worker.js`.
- **Two chunk sizes chosen for memory and network together.** Plaintext chunks are 1 MiB so the encryption pipeline never holds more than that in memory at a time. Parts are 16 MiB so each multipart PUT moves a meaningful payload without being rejected by storage providers. The 17-byte overhead per chunk (`CRYPTO_ABYTES`) is baked into the cipher chunk size. File: `lib/crypto/format.js`.
- **Wrapped mode vs raw mode.** When there is exactly one file and `wrap` is false, the pipeline streams the file straight into the encryption buffer (no zip container). When there is more than one file (or `wrap` is true), the pipeline builds a streaming zip with `fflate`'s `Zip` and `ZipPassThrough`, interleaving each entry's read with the chunk encryption. The recipient worker streams decrypted chunks directly into `fflate`'s streaming `Unzip` when the `WRAPPED` flag is set, or streams raw file chunks when unset. Files: `lib/pipeline/main.js`, `lib/download/worker.js`.
- **Upload encryption and download decryption both run in module Web Workers.** `lib/pipeline/worker.js` and `lib/download/worker.js` are spawned as `new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })` and receive the CEK as a transferred `ArrayBuffer` (zero copy). The upload worker streams 16 MiB parts to the main thread with `partAck` backpressure (`MAX_IN_FLIGHT_PARTS = 2`) so each part is uploaded and released immediately rather than buffered in memory. The download worker streams decrypted chunks into `fflate.Unzip` and posts `file`, `fileChunk`, and `fileEnd` messages so the main thread assembles a `Blob` per file without concatenating full plaintext buffers in JS heap. Files: `lib/pipeline/client.js`, `lib/pipeline/worker.js`, `lib/download/useDownloadShare.js`, `lib/download/worker.js`.
- **Dynamic imports keep the crypto bundle off the critical path.** `useEncryptShare` only `import()`s `lib/crypto/keys.js`, `lib/pipeline/client.js` (the wrapper around `lib/pipeline/worker.js`), `lib/shares.js`, and `lib/env.js` when the user clicks "Encrypt and Upload". libsodium-wrappers-sumo is the largest dependency in the project, so deferring it materially shortens initial load. Files: `components/share/useEncryptShare.js`, `lib/crypto/sodium.js`.
- **Progress throttling in the worker.** The worker emits `progress` no more than every 100 ms so the UI does not drown in postMessage traffic. The main thread additionally coalesces with `requestAnimationFrame` so the progress bar updates at most once per frame. Files: `lib/download/worker.js`, `components/share/useEncryptShare.js`.
- **Abort is honored at every chunk boundary.** Both the encryption pipeline and the decryption worker check their abort flag at each chunk read, each zip callback, and each `crypto_secretstream_xchacha20poly1305_push`. The orchestrating hooks also abort the in-flight `fetch` via an `AbortController` so a mid-upload cancel propagates to multipart PUTs. Files: `lib/pipeline/main.js`, `lib/pipeline/client.js`, `lib/download/worker.js`, `components/share/useEncryptShare.js`, `lib/download/useDownloadShare.js`.
- **The recipient page gates every render on `useIsClient` and a present CEK.** The page short-circuits to a "Missing decryption key" screen before any SWR fetch, so a user who pastes the URL without the fragment gets a clear error and never wastes a download-use. File: `app/s/[shareId]/page.jsx`.
- **Consume-vs-refresh split for download URLs.** The recipient page calls `consumeShareDownload` once on first decrypt (which decrements `remainingUses` and returns a signed URL), and `fetchShareDownloadUrl` only to re-mint the URL when it has expired mid-flow. Both writes are mirrored into the local SWR cache so the metadata display stays consistent without a refetch. Files: `lib/download/index.js`, `app/s/[shareId]/page.jsx`.
- **The "secured" guard on the ready card.** The share form mounts a `beforeunload` listener that fires only while `phase === 'ready'` and only if the user has not yet copied, downloaded, or native-shared the link (`securedRef`). The "New share" reset action is intercepted by a `ConfirmDialog` that warns the link will be lost. This is the only place the codebase trades a small UX interruption for a real safety guarantee. File: `components/share/ShareForm.jsx`.

### Network and data access

- **Two axios instances with different semantics.** `api` is the default, with `withCredentials: true` and raw server messages. `publicApi` is the unauthenticated variant with `humanizeMessages: true`, used by the recipient page so the raw `INVALID_CEK` and `EXPIRED` codes get humanized before they bubble up. Both share the same response interceptor that unwraps `{ success, data }` envelopes and normalizes errors into real `Error` instances with `code` and `status`. File: `lib/api.js`.
- **Separate `putBlob` for multipart uploads.** Multipart PUTs go through a one-off `putBlob(url, blob, options)` that sets `Content-Type: application/octet-stream`, sets `maxRedirects: 0` (presigned URLs cannot follow), and uses `transformRequest: [data => data]` so axios does not try to JSON-encode the binary blob. This is also the only call that returns the raw response so the orchestrator can read the `ETag` header. File: `lib/api.js`.
- **Three-attempt exponential backoff on part PUTs.** `useEncryptShare` retries each part up to 3 times with delays of 1s, 3s, and 9s. Aborts short-circuit immediately. After the final attempt the part is reported as an error and the pipeline tears down. File: `components/share/useEncryptShare.js`.
- **Optimistic updates with revalidation on revoke.** Both `app/dashboard/shared/page.jsx` and `components/dashboard/OverviewClient.jsx` use SWR's `mutate(asyncFn, { revalidate: true })` to flip the local share to `REVOKED` synchronously, then call the server, then let the background revalidation reconcile. The user gets instant feedback even on a slow network.
- **SWR config: 10s dedupe, 3 retries, focus revalidation by default, with per-hook opt-outs.** `SWRProvider` enables `revalidateOnFocus` and `shouldRetryOnError` for live dashboard data. `useTier` and `useDownloadShare` opt out of focus revalidation because subscription limits and streaming downloads should not refire on a tab switch. Files: `components/providers/SWRProvider.jsx`, `lib/useTier.js`.
- **Plan fallback inside `useTier`.** The hook ships a `FALLBACK` constant with the FREE-plan limits and uses it whenever SWR returns `undefined`. This means every tier-sensitive surface renders with sensible FREE values during the initial null period and never flickers between "no plan" and "FREE". File: `lib/useTier.js`.

### State, forms, and UI primitives

- **`react-hook-form` is the single form library.** Every form (login, signup, reset, verify, settings name/email/password/delete, share options) uses it with `mode: 'onChange'`. Live password strength uses `useWatch` to drive the inline rules and the strength bars. The `useEditableField` hook wraps it to provide a "view / edit" toggle that resets the editing flag whenever `resetKey` (the server value) changes, so the card collapses back to display mode after a save. Files: auth and settings pages, plus `lib/useEditableField.js`.
- **Reusable field class strings.** `inputClass`, `inputErrorClass`, `labelClass`, and `fieldClass(hasError)` are defined once in `lib/fieldClasses.js` and consumed by every form. Changing the focus ring or the error border in one place updates every form.
- **`useIsClient` is a zero-cost hydration flag.** Built on `useSyncExternalStore` with `subscribe = () => () => {}` (no real subscription) and a snapshot that returns `true` on the client and `false` on the server. Preferred over `useEffect` because it produces no client/server mismatch warning and never re-renders. File: `lib/useIsClient.js`.
- **Modal is a focus-managed dialog with a body scroll lock.** It sets focus on mount, listens for `Escape`, restores the previous `body.style.overflow` on close, and closes on backdrop click only when the click target is the backdrop itself. `ConfirmDialog` is a thin wrapper that adds cancel/confirm buttons and a destructive style. Files: `components/ui/Modal.jsx`, `components/ui/ConfirmDialog.jsx`.
- **`MobileNav` locks scroll manually.** Rather than using the browser's `overflow: hidden` (which can cause layout shift on iOS), it sets `body.style.position = 'fixed'`, `top = -<scrollY>px`, and restores the previous scroll position on close. The `pathname` effect closes the drawer on every navigation. File: `components/dashboard/MobileNav.jsx`.
- **`Container` is the single max-width wrapper.** Every marketing section uses it; no other file sets the section width. File: `components/layouts/Container.jsx`.
- **Button styles are component classes, not utility soup.** `.btn-primary` and `.btn-secondary` are defined under `@layer components` in `app/globals.css` and referenced everywhere so the orange glow, the active scale, and the disabled opacity are uniform.

### Performance and bundle hygiene

- **Three heavy surfaces are split out via `next/dynamic`.** `LazyCobeGlobe` and `LazyShareForm` use `ssr: false` and a fallback. `useEncryptShare` further splits the crypto and pipeline modules behind a button click. The marketing page can render with the fonts and Sonner toaster and stay interactive while the heavier chunks load in the background. Files: `components/layouts/LazyCobeGlobe.jsx`, `components/share/LazyShareForm.jsx`, `components/share/useEncryptShare.js`.
- **Package import optimization for icon-heavy libraries.** `next.config.js` sets `experimental.optimizePackageImports: ['lucide-react', 'sonner', 'better-auth']`, which lets Next.js tree-shake the unused exports and shrink the initial bundle.
- **Image optimization with a year-long cache.** `next.config.js` configures AVIF and WebP first, an explicit `deviceSizes` and `imageSizes` array, and `minimumCacheTTL: 31536000`. The hero image is loaded with `priority`, `fetchPriority="high"`, and `quality={100}` so the LCP image is in cache before paint. File: `components/layouts/Banner.jsx`.
- **API rewrite for single-domain deployments.** `next.config.js` rewrites `/api/:path*` to `${API_PROXY_TARGET}/api/:path*` so the client and the backend can live behind one domain in production while the frontend still calls relative `/api/...` paths during development.
- **The cobe globe is gated on WebGL and `requestAnimationFrame`.** `CobeGlobe` checks for a `webgl` context, falls back silently if missing, and tears down the cobe instance plus the animation frame on unmount. The `dynamic` import prevents the cobe bundle from loading on screens that never render the globe. File: `components/layouts/CobeGlobe.jsx`.
- **`pnpm-workspace.yaml` opts out of native builds.** `sharp: false` and `unrs-resolver: false` are set so pnpm does not try to compile the optional native bindings. This keeps CI installs fast and reproducible.

### SEO, metadata, and discoverability

- **Per-route `*-seo.js` files are co-located with the root layout.** Each export pair (`metadata` + `structuredData`) is a single object so the route's `layout.jsx` only needs to import both and inject the JSON-LD via `<StructuredData />`. Files: `app/landing-seo.js`, `app/login-seo.js`, `app/signup-seo.js`, plus the `layout.jsx` files that consume them.
- **JSON-LD as a tiny helper, not a library.** `StructuredData` is a 4-line component that renders a `type="application/ld+json"` script with the payload as escaped children (avoiding `dangerouslySetInnerHTML` and the XSS risk it carries). File: `app/StructuredData.jsx`.
- **Sitemap is server-rendered and static.** `app/sitemap.js` returns three entries with hardcoded change frequencies and priorities, anchored at the canonical production host.
- **Open Graph images are pre-encoded in three formats.** `og-image.png`, `og-login.png`, and `og-signup.png` are the canonical 1200x630 PNGs; the `.webp` variants exist for browsers that prefer them. The `next/image` pipeline emits AVIF/WebP automatically from the PNG source. Files: `public/images/`, plus the `*-seo.js` files.
- **Favicons resolve from the same source.** `app/icon.svg` is the canonical brand mark; the `app/layout.jsx` `icons` block wires `icon.svg`, `favicon.ico`, and `apple: /icons/icon.png` so every browser context picks the right one. Files: `app/layout.jsx`, `public/icons/`.

### Tooling and conventions

- **Flat ESLint config with Prettier as the final layer.** `eslint.config.mjs` spreads `nextVitals` and `nextTs` and ends with `eslint-config-prettier`, so any rule Prettier owns is turned off in ESLint. Keeps the two tools out of each other's way.
- **Prettier with tabs and a generous line width.** `.prettierrc` sets `tabWidth: 4`, `useTabs: true`, `printWidth: 9999`, `bracketSameLine: true`, `singleQuote: true`, and `trailingComma: 'all'`. The `printWidth` of 9999 is the codebase's quiet admission that horizontal space is cheaper than a wrapped Tailwind class.
- **Prettier ignores the lockfiles and `public/`.** `.prettierignore` skips `node_modules`, `.next`, `dist`, `build`, `coverage`, the lockfiles, the public directory (binary assets), and everything under `.env.*` except `.env.example`.
- **`AGENTS.md` / `CLAUDE.md` are generated, not hand-written.** The block at the top of `AGENTS.md` is re-added by `next dev` and is referenced from `CLAUDE.md`. The project treats them as framework output, not project documentation.
- **Error normalization happens in two places.** `humanizeServerMessage` rewrites ISO dates in server messages to relative phrases and cleans up artifacts like `on in 2 hours ago`. `formatErrorMessage` maps known server codes (`INVALID_EMAIL_OR_PASSWORD`, `USER_ALREADY_EXISTS`, `TOO_MANY_REQUESTS`, etc.) to user-friendly strings. Together they ensure the UI never shows a raw `INVALID_CREDENTIALS` or a server-side `Timestamps` object. File: `lib/formatError.js`.

---

## Authentication and Authorization

The implementation detail of every decision below is documented in [Architectural Decisions > Authentication and authorization](#authentication-and-authorization). This section is the operational reference: who can be where, and when.

- **Anonymous users** can reach `/`, `/login`, `/signup`, `/reset-password`, `/verify-email`, and `/s/<id>`. Anywhere else, `proxy.js` redirects to `/login?redirectTo=<originalPath>`.
- **Signed-in unverified users** are funneled to `/verify-email` by `proxy.js`, `AuthGuard`, and `GuestGuard` alike.
- **Signed-in verified users** can reach `/dashboard/*` and `/s/<id>`. Trying to open `/login`, `/signup`, or `/reset-password` while signed in sends them to `/dashboard`.
- **Recipients of `/s/<id>`** need no account, but the page refuses to render until both the shareId and the `#<CEK>` fragment are present.

The `signOut` action is centralized in `lib/signOut.js` so the verify-email, settings session card, and settings delete card share one error-handling shape.

---

## Zero-Knowledge Encryption Pipeline

### Sender flow

1. The user picks files in `FileDropzone`. The dropzone enforces the per-plan total cap (`maxShareSize`) and rejects overflows with a toast.
2. The user configures use-limit mode (unlimited or a fixed number of opens) and an expiration in hours and minutes, both bounded by `maxExpiryHours`.
3. On submit, `useEncryptShare` dynamically imports the crypto and pipeline modules, generates a fresh 32-byte CEK with `crypto_secretbox_keygen`, and calls `POST /api/v1/shares` upfront with the estimated encrypted size. The backend returns a `shareId` and an array of presigned multipart upload URLs.
4. `lib/pipeline/worker.js` (via `lib/pipeline/main.js`) streams the files in a Web Worker through `fflate`'s `Zip` (with `ZipPassThrough`) and a libsodium `crypto_secretstream_xchacha20poly1305` push state, slicing 1 MiB + 17 B ciphertext chunks into 16 MiB parts and transferring each part to the main thread under `partAck` backpressure.
5. Each 16 MiB part is immediately uploaded with `PUT` to its presigned URL as it is produced (retrying up to 3 times with exponential backoff: 1s, 3s, 9s), capturing the returned `ETag` header and releasing the part `Blob`. Once all parts finish, `useEncryptShare` posts the part list and final `objectSize` to `POST /api/v1/shares/<id>/complete`.
6. The frontend builds the share URL as `${APP_BASE_URL}/s/${shareId}#${encodeCEK(cekBytes)}` where `encodeCEK` uses `URLSAFE_NO_PADDING` base64.
7. The ready card shows the link once, encourages copy / native share / download-as-text, and uses a `beforeunload` warning to prevent accidental closure before the user has secured the link.

The encryption format is documented in `lib/crypto/format.js`:

- Magic bytes `OBSC` (4 bytes) to identify the container.
- `FORMAT_VERSION` (1 byte), `flags` (1 byte, `WRAPPED = 0x01` to indicate zip wrapping), `chunkSizeLog2` (1 byte), reserved (1 byte).
- A 24-byte secretstream header produced by `crypto_secretstream_xchacha20poly1305_init_push`.
- Ciphertext chunks of `PLAINTEXT_CHUNK_SIZE + 17` bytes.

### Recipient flow

1. The recipient opens `/s/<shareId>#<base64Key>`. The page reads the fragment, decodes the base64url CEK, and validates its length (must be 32 bytes).
2. The page calls `GET /api/v1/public/shares/<id>` for share metadata (file count, total size, expiry, remaining uses).
3. The user clicks "Decrypt". The page calls `POST /api/v1/public/shares/<id>/download` to obtain a short-lived signed download URL and consumes a use.
4. The page hands the URL and a transferred copy of the CEK to a freshly-spawned module Web Worker (`lib/download/worker.js`).
5. The worker streams the response body, validates the object header, runs `crypto_secretstream_xchacha20poly1305_pull` per chunk, and streams each plaintext chunk either directly (`fileChunk`) for unwrapped single-file shares or through `fflate`'s streaming `Unzip` for wrapped shares.
6. The main thread receives `file`, `fileChunk`, and `fileEnd` messages, assembles a `Blob` per file, and lets the user download individual files or all of them. A "Refresh download link" button calls `POST /api/v1/public/shares/<id>/download-url` to re-mint the signed URL if it expired mid-flow.

The worker emits `progress` messages no more than every 100 ms so the UI never drowns in postMessage traffic, and the main thread accumulates the most recent values via `requestAnimationFrame` for smooth progress bars.

---

## Design System

### Theme tokens (`app/globals.css`)

| Token          | Value     | Purpose                                         |
| -------------- | --------- | ----------------------------------------------- |
| `--primary`    | `#ffffff` | Headings and primary text on dark surfaces      |
| `--secondary`  | `#b9b7d0` | Secondary text, captions, dimmed labels         |
| `--tertiary`   | `#f2ae70` | Accent orange, used for CTAs, focus, highlights |
| `--quaternary` | `#303047` | Surfaces, borders, dividers                     |
| `--background` | `#171625` | App background                                  |
| `--input-bg`   | `#1d1b2c` | Form fields, cards                              |

These map to Tailwind utilities (`bg-tertiary`, `text-secondary`, `border-quaternary/60`, etc.) via `@theme`. Two utility component classes are exposed under `@layer components`: `.btn-primary` (the orange CTA) and `.btn-secondary` (the outlined secondary button). Sonner success/error colors, status badges, scrollbars, and selection styles all reference the same variables.

### Typography

Two Google fonts are loaded in `app/layout.jsx`:

- `Bricolage_Grotesque` mapped to `--font-bricolage`, used for headings, brand, and emphasis.
- `Instrument_Sans` mapped to `--font-instrument`, the default body sans.

### Sonner toaster

A single `<Toaster />` is mounted in the root layout. The colors are aligned with the theme so success messages inherit the orange accent and errors use a red ring. The `className: 'font-sans'` override forces the instrument sans family inside toasts.

### Status badges and states

Three places define visual status states because the semantics differ:

- `OverviewClient` defines its own compact `StatusBadge` with `ACTIVE`, `UPLOADING`, `REVOKED`, `EXPIRED` palettes.
- The shared-shares page uses a similar but separate mapping (`ACTIVE`, `UPLOADING`, `EXPIRED`, `EXHAUSTED`, `REVOKED`, `FAILED`).
- `ShareForm` keeps its own two-tone states (red for "not yet saved", green for "saved") because the semantics differ (security state vs lifecycle state).

### Animations

- A custom `how-to-use-progress` keyframe drives the auto-advancing carousel in the HowToUse section.
- All transitions are 500ms by convention (Tailwind's `duration-500`), keeping the motion language consistent.
- The `MobileNav` uses a manual scroll-lock so the underlying page does not jump when the drawer opens.
- The HowToUse progress bar intentionally uses `transition-none` so the bar fills smoothly via `requestAnimationFrame` rather than CSS easing.

---

## Data Fetching and State

- **SWR provider**: `components/providers/SWRProvider.jsx` configures a single global fetcher (`api.get(url).then(r => r.data)`), `revalidateOnFocus`, `shouldRetryOnError`, a 10-second dedupe, and 3 retries.
- **Per-page overrides**: `useTier` and `useDownloadShare` opt out of focus revalidation where it would be wrong (subscription limits, streaming downloads).
- **Mutations**: All revoke actions use SWR's `mutate(localFn, { revalidate: true })` pattern so the UI optimistically updates the row to `REVOKED` and then revalidates the list.
- **Forms**: All forms are `react-hook-form` with `mode: 'onChange'`. Password strength uses `useWatch` to drive the live bars and the inline rules.
- **`SWRConfig.mutate('/api/v1/shares')`** is fired by `useEncryptShare` after a successful upload so the dashboard's shares list updates without a refresh.
- **Suspense boundaries** wrap `useSearchParams` consumers (`SignInForm`, `ResetPasswordForm`, `VerifyEmailInner`, `PaymentSuccessBanner`) so Next.js can prerender the surrounding shell.

---

## Environment Variables

| Name                  | Default                               | Purpose                                                                                                                             |
| --------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000`               | Backend base URL. Used by axios and the better-auth client.                                                                         |
| `NEXT_PUBLIC_APP_URL` | `window.location.origin` (in browser) | Used to build the absolute share URL the recipient opens.                                                                           |
| `API_PROXY_TARGET`    | `http://localhost:3000`               | Target for the `/api/*` rewrite in `next.config.js` (used when the client and the API live on different origins behind one domain). |

A working `.env.example` is provided. The shipped `.env` points the API at the deployed Vercel backend so the app works without a local backend, but it is intentionally gitignored so secrets and per-developer URLs do not leak.

---

## Local Development

### Prerequisites

- Node.js compatible with Next.js 16 and React 19.
- pnpm 12.8.1 (the version pinned in `package.json`).

### Install and run

```bash
pnpm install
cp .env.example .env
pnpm dev
```

The dev server defaults to `http://localhost:3000`. Both the marketing site and the dashboard are reachable from the same origin.

### Scripts

| Script        | Purpose                                |
| ------------- | -------------------------------------- |
| `pnpm dev`    | Start the development server           |
| `pnpm build`  | Production build                       |
| `pnpm start`  | Start the production server            |
| `pnpm lint`   | ESLint with the Next + Prettier config |
| `pnpm format` | Prettier write across the repo         |

### Backend

The backend that exposes `/api/v1/...` and `/api/auth/...` is not part of this repository. For full functionality, run it locally and either:

- set `NEXT_PUBLIC_API_URL` to its origin, or
- set `API_PROXY_TARGET` to its origin so the rewrite in `next.config.js` can proxy the calls when the two share a domain.

---

## Build and Deployment

The application is deployed to Vercel. The Vercel project:

- Uses the `client/` directory as the project root.
- Inherits the same env vars as local development, with the production values pointing at the deployed backend.
- Runs `pnpm install && pnpm build` as the build command.

`next.config.js` configures:

- `poweredByHeader: false` to drop the `X-Powered-By: Next.js` header.
- `reactStrictMode: true` for safer dev double-rendering.
- `experimental.optimizePackageImports: ['lucide-react', 'sonner', 'better-auth']` so tree-shaking can drop unused icon code.
- Image optimization with AVIF and WebP first, device sizes that match common breakpoints, and a 1-year `minimumCacheTTL`.
- An `/api/:path*` rewrite to `API_PROXY_TARGET` so a single domain can host both client and API in production.

---

## SEO and Discoverability

- **Per-route metadata**: `landing-seo.js`, `login-seo.js`, and `signup-seo.js` are co-located next to the root layout and consumed by their respective `app/<route>/layout.jsx`.
- **JSON-LD**: `StructuredData.jsx` is a tiny helper that injects a `<script type="application/ld+json">` block. It is used three times: landing (`WebApplication`), login (`LoginAction`), signup (`SignUpAction`).
- **Sitemap**: `app/sitemap.js` produces a 3-entry sitemap (root, signup, login) with a weekly/monthly cadence.
- **Robots**: `public/robots.txt` allows the entire site but disallows `/dashboard/*`, `/verify-email`, `/reset-password`, and `/s/`. The sitemap URL points at the deployed Vercel host.
- **Open Graph**: Every page defines a custom `og-image` (`og-image.png`, `og-login.png`, `og-signup.png`) with a 1200x630 canvas.
- **Favicons**: `app/icon.svg` is the source of truth, mirrored as `public/icons/icon.svg`, `public/icons/icon.png`, and `public/icons/icon.ico`. The `app/layout.jsx` icons block wires all three.

---

## Code Quality and Conventions

- **Indentation**: Tabs, single quotes, trailing commas, `bracketSameLine: true`, and an effectively unlimited line width (per `.prettierrc`).
- **Lint**: Flat config that pulls in `eslint-config-next` (core-web-vitals + typescript) and ends with `eslint-config-prettier` to disable rules Prettier owns.
- **Prettier ignore**: `.prettierignore` skips the lockfiles, `dist`, `build`, and the `public/` directory.
- **Conventions**:
    - `"use client"` at the top of every file that touches hooks, browser APIs, or SWR.
    - Server components import `metadata` from a colocated `*-seo.js` and inject structured data through `<StructuredData />`.
    - Pure utilities live in `lib/`, presentational components in `components/ui/`, feature components in `components/<feature>/`, and section compositions in `components/layouts/`.
    - Hooks start with `use*` and live in `lib/` (or in the same file as a one-off when very small).
    - Tailwind class strings follow the natural ordering already in the codebase; `prettier-plugin-tailwindcss` is the optional next step.
    - All axios calls return unwrapped data; the envelope is only inspected when the caller needs the raw payload.

---

## Recap

- The frontend is a single Next.js 16 App Router application with three routing trees: marketing, authenticated dashboard, public recipient.
- Zero-knowledge encryption is real, not aspirational: XChaCha20-Poly1305 in `secretstream` mode, keys transported in URL fragments only, decryption offloaded to a module Web Worker, and the container format documented in `lib/crypto/format.js`.
- Auth is layered: `proxy.js` at the edge, `AuthGuard` / `GuestGuard` after hydration, and SWR-key gating on protected data.
- The design system is a single CSS-variable palette exposed to Tailwind and to Sonner, with a 500ms transition convention and component-class buttons.
- The data layer is SWR everywhere, with a global fetcher, per-hook opt-outs for focus revalidation, and optimistic mutations on revoke.
- The codebase ships no abstractions that are not earned: every helper in `lib/` solves a problem a page or hook already had, and every dynamic import boundary is justified by either bundle size or runtime weight.
