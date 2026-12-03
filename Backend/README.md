# 🛡️ Obscura Backend API

> **Zero-Knowledge Oriented Encrypted File Sharing REST API Service**
> Built with Node.js, Express, TypeScript, Better Auth, Prisma ORM, Neon PostgreSQL, Stripe Billing, S3-Compatible Object Storage, and Vercel Serverless.

---

## 🚀 Key Features

* **🔐 Zero-Knowledge File Sharing Architecture:** Client-side encryption keys remain private. Server only manages metadata, presigned upload URLs, atomic download counts, and resumption tokens.
* **🔑 Better Auth Authentication:** Secure Email/Password registration, Email Verification links via Nodemailer SMTP, password reset flows, and Google OAuth 2.0 readiness.
* **☁️ S3-Compatible Object Storage Integration:** Fast, multi-part presigned `PUT` uploads and presigned `GET` downloads directly via S3-compatible object storage.
* **💳 Stripe Subscriptions & Live Webhooks:** Automated FREE vs PRO Tier management (250MB / 12h for Free, 2GB / 7 days for Pro) with Stripe Checkout sessions and Webhook processing.
* **🛡️ Security & Tier Limit Enforcement:** Rate limiting, dynamic size/expiry enforcement, and instant share revocation (deleting files from Cloud storage).
* **⚡ Vercel Serverless Ready:** Zero-config TypeScript bundling powered by `tsup` & `@vercel/node`.

---

## 🛠️ Tech Stack

* **Runtime & Framework:** Node.js, Express.js, TypeScript
* **Bundler & Build Tool:** `tsup`, `tsx`, `@vercel/node`
* **Database & ORM:** PostgreSQL (Neon DB), Prisma ORM 7
* **Authentication:** Better Auth (Prisma Adapter) + Nodemailer SMTP
* **Object Storage:** S3-Compatible Object Storage (`@aws-sdk/client-s3`)
* **Payments & Billing:** Stripe Node SDK & Stripe Webhooks
* **Documentation & Testing:** OpenAPI / Swagger UI & Postman Collection

---

## 📌 API Endpoints Overview

### 🔑 1. Authentication (`/api/auth/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/sign-up/email` | Register new account & trigger email verification |
| `POST` | `/api/auth/sign-in/email` | Log in and receive session cookies |
| `GET` | `/api/auth/get-session` | Get current active session user profile |
| `POST` | `/api/auth/forget-password` | Request password reset link |
| `POST` | `/api/auth/reset-password` | Reset password using email token |
| `POST` | `/api/auth/change-password` | Change password for logged-in user |
| `POST` | `/api/auth/sign-out` | Logout and clear session cookies |

### 👤 2. User Profile (`/api/v1/user/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/user/me` | Fetch profile details & active subscription status |
| `PATCH` | `/api/v1/user/update-profile` | Update profile display name |
| `DELETE` | `/api/v1/user/delete-account` | Delete user account & clean up all uploaded objects |

### 📦 3. Shares Module (`/api/v1/shares/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/shares` | Initiate share & receive S3 presigned PUT URLs |
| `GET` | `/api/v1/shares` | List active shares owned by logged-in user |
| `POST` | `/api/v1/shares/:id/complete` | Complete multipart upload & activate share |
| `POST` | `/api/v1/shares/:id/revoke` | Instantly revoke share & delete object from cloud storage |

### 🌐 4. Public Access (`/api/v1/public/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/public/shares/:id` | View public share metadata & get `grantToken` |
| `POST` | `/api/v1/public/shares/:id/download-url` | Generate presigned GET download URL using `grantToken` |

### 💳 5. Subscriptions (`/api/v1/subscriptions/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/subscriptions/tier` | Get active user tier limits |
| `POST` | `/api/v1/subscriptions/checkout` | Create Stripe Pro Subscription Checkout Session |
| `POST` | `/api/v1/subscriptions/portal` | Create Stripe Customer Portal session |
| `POST` | `/api/v1/subscriptions/webhook` | Stripe Live Webhook Handler |

---

## ⚙️ Environment Variables

Create a `.env` file in the project root:

```env
# Server & Environment
PORT=4000
NODE_ENV=development
APP_URL=http://localhost:3000
BETTER_AUTH_URL=http://localhost:4000
BETTER_AUTH_SECRET="obscura_super_secret_auth_key_2026_random"
BCRYPT_SALT_ROUNDS=12

# Database Connection (Neon PostgreSQL)
DATABASE_URL="postgresql://user:password@neon.tech/neondb?sslmode=require"

# S3-Compatible Object Storage
R2_ENDPOINT=https://<your-s3-compatible-endpoint>
R2_ACCOUNT_ID=<your-account-id-or-endpoint>
R2_ACCESS_KEY_ID=your_access_key
R2_SECRET_ACCESS_KEY=your_secret_key
R2_BUCKET=obscura

# Stripe Billing
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_PRICE_ID=price_...

# Email Notification Setup
SMTP_USER=your_email@gmail.com
SMTP_PASS="your_app_password"
```

---

## 💻 Local Setup & Installation

1. **Clone the Repository:**
   ```bash
   git clone https://github.com/your-username/obscura-backend.git
   cd obscura-backend
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Database Push & Client Generation:**
   ```bash
   npx prisma db push
   npx prisma generate
   ```

4. **Start Development Server:**
   ```bash
   npm run dev
   ```
   Server will start at `http://localhost:4000`.

5. **Build for Production:**
   ```bash
   npm run build
   ```

---

## 🚀 Vercel Deployment

Deploy directly to Vercel via CLI:

```bash
npm i -g vercel
vercel --prod
```

Ensure the following Environment Variables are configured in **Vercel Project Settings**:
* `NODE_ENV` = `production`
* `APP_URL` = `https://your-frontend.vercel.app`
* `BETTER_AUTH_URL` = `https://your-backend.vercel.app`
* All `DATABASE_URL`, `STRIPE_*`, `R2_*`, `SMTP_*` values.

---

## 📄 License

Copyright (c) Obscura team. All rights reserved. See [LICENSE](../LICENSE) for details.
