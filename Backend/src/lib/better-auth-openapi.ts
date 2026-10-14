// src/lib/better-auth-openapi.ts
//
// Hand-maintained OpenAPI registrations for the better-auth routes mounted in
// app.ts at `/api/auth/*`. These routes are owned by the `better-auth` library
// (not this repo) so we can't auto-generate them from our own zod schemas — we
// re-declare them here based on better-auth's public API surface (v1.7.x).
//
// If we upgrade better-auth to a new major version, re-verify each path,
// request body, and response against their docs:
//   https://better-auth.com/docs/api-reference
//
// The Zod schemas below are illustrative (not enforced at runtime) — better-auth
// does its own server-side validation against the same shapes. They exist here
// purely to drive OpenAPI generation.
import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "./openapi-bootstrap";
import { ErrorResponseSchema } from "./openapi-schemas";

const registry = new OpenAPIRegistry();
const cookieAuth = [{ cookieAuth: [] }];
const tags = ["Authentication (Better-Auth)"];

// ---------- Shared schemas ----------

const UserSchema = z
  .object({
    id: z.string().openapi({ example: "user_abc123" }),
    email: z.string().email().openapi({ example: "user@example.com" }),
    name: z.string().nullable().openapi({ example: "Mahir Ashhab" }),
    image: z.string().url().nullable().optional(),
    emailVerified: z.boolean().openapi({ example: false }),
    role: z.string().optional().openapi({ example: "USER" }),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .openapi("BetterAuthUser");

const SessionSchema = z
  .object({
    id: z.string(),
    userId: z.string(),
    token: z.string(),
    expiresAt: z.string(),
    ipAddress: z.string().nullable().optional(),
    userAgent: z.string().nullable().optional(),
    createdAt: z.string().optional(),
  })
  .openapi("BetterAuthSession");

// ---------- Routes ----------

registry.registerPath({
  method: "post",
  path: "/api/auth/sign-up/email",
  tags,
  summary: "Register Email & Password",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z
            .object({
              email: z.string().email().openapi({ example: "user@example.com" }),
              password: z.string().min(8).openapi({ example: "UserPassword123!" }),
              name: z.string().min(1).openapi({ example: "Mahir Ashhab" }),
              callbackURL: z.string().url().optional(),
            })
            .openapi("SignUpEmailRequest"),
        },
      },
    },
  },
  responses: {
    200: {
      description: "User created. Returns the user and a session token is set as a cookie.",
      content: {
        "application/json": {
          schema: z
            .object({
              token: z.string().nullable(),
              user: UserSchema,
            })
            .openapi("SignUpEmailResponse"),
        },
      },
    },
    422: { description: "Email already in use or invalid payload", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/sign-in/email",
  tags,
  summary: "Login Email & Password",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z
            .object({
              email: z.string().email().openapi({ example: "user@example.com" }),
              password: z.string().min(1).openapi({ example: "UserPassword123!" }),
              callbackURL: z.string().url().optional(),
            })
            .openapi("SignInEmailRequest"),
        },
      },
    },
  },
  responses: {
    200: {
      description: "Logged in. Session cookie set.",
      content: {
        "application/json": {
          schema: z
            .object({
              token: z.string().nullable(),
              user: UserSchema,
            })
            .openapi("SignInEmailResponse"),
        },
      },
    },
    401: { description: "Invalid credentials", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/sign-out",
  tags,
  summary: "Logout Current Session",
  security: cookieAuth,
  responses: {
    200: { description: "Session cookie cleared and revoked in DB" },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/auth/get-session",
  tags,
  summary: "Get Current Active Session",
  security: cookieAuth,
  responses: {
    200: {
      description: "Returns the active session and user, or null if unauthenticated.",
      content: {
        "application/json": {
          schema: z
            .union([
              z.object({ user: UserSchema, session: SessionSchema }).openapi("ActiveSession"),
              z.null(),
            ])
            .openapi("GetSessionResponse"),
        },
      },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/forget-password",
  tags,
  summary: "Request Password Reset Email",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z
            .object({
              email: z.string().email().openapi({ example: "user@example.com" }),
              redirectTo: z
                .string()
                .url()
                .openapi({ example: "http://localhost:3000/reset-password" }),
            })
            .openapi("ForgetPasswordRequest"),
        },
      },
    },
  },
  responses: {
    200: { description: "Reset link email dispatched (always 200 to avoid email enumeration)" },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/reset-password",
  tags,
  summary: "Reset Password using Token",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z
            .object({
              newPassword: z.string().min(8).openapi({ example: "NewSecretPassword123!" }),
              token: z.string().openapi({ example: "RESET_TOKEN_FROM_EMAIL" }),
            })
            .openapi("ResetPasswordRequest"),
        },
      },
    },
  },
  responses: {
    200: { description: "Password reset successfully" },
    401: { description: "Invalid or expired token", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/change-password",
  tags,
  summary: "Change Password (Logged In)",
  security: cookieAuth,
  request: {
    body: {
      content: {
        "application/json": {
          schema: z
            .object({
              currentPassword: z.string().openapi({ example: "UserPassword123!" }),
              newPassword: z.string().min(8).openapi({ example: "NewSecretPassword123!" }),
              revokeOtherSessions: z.boolean().optional().openapi({ example: true }),
            })
            .openapi("ChangePasswordRequest"),
        },
      },
    },
  },
  responses: {
    200: { description: "Password changed" },
    401: { description: "Current password incorrect or not signed in", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/change-email",
  tags,
  summary: "Request Email Change",
  security: cookieAuth,
  request: {
    body: {
      content: {
        "application/json": {
          schema: z
            .object({
              newEmail: z.string().email().openapi({ example: "newemail@example.com" }),
              callbackURL: z.string().url().openapi({ example: "http://localhost:3000/dashboard" }),
            })
            .openapi("ChangeEmailRequest"),
        },
      },
    },
  },
  responses: {
    200: { description: "Verification email sent to the new address" },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/send-verification-email",
  tags,
  summary: "Send Email Verification Link",
  request: {
    body: {
      content: {
        "application/json": {
          schema: z
            .object({
              email: z.string().email().openapi({ example: "user@example.com" }),
              callbackURL: z.string().url().openapi({ example: "http://localhost:3000/dashboard" }),
            })
            .openapi("SendVerificationEmailRequest"),
        },
      },
    },
  },
  responses: {
    200: { description: "Verification email sent" },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/auth/verify-email",
  tags,
  summary: "Verify Email using Token (from email link)",
  request: {
    query: z
      .object({
        token: z.string().openapi({ description: "Verification token from the email link" }),
        callbackURL: z.string().url().optional(),
      })
      .openapi("VerifyEmailQuery"),
  },
  responses: {
    200: { description: "Email verified. Redirects to callbackURL." },
    401: { description: "Invalid or expired token", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});

// ---------- Social sign-in (Google is enabled in lib/auth.ts) ----------

registry.registerPath({
  method: "get",
  path: "/api/auth/sign-in/social",
  tags,
  summary: "Start Social Sign-In (Google)",
  request: {
    query: z
      .object({
        provider: z.enum(["google"]).openapi({ example: "google" }),
        callbackURL: z.string().url().optional(),
      })
      .openapi("SignInSocialQuery"),
  },
  responses: {
    302: { description: "Redirects to the provider's OAuth consent screen" },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/auth/callback/google",
  tags,
  summary: "Google OAuth Callback",
  request: {
    query: z
      .object({
        code: z.string().openapi({ description: "OAuth authorization code from Google" }),
        state: z.string().optional(),
      })
      .openapi("GoogleOAuthCallbackQuery"),
  },
  responses: {
    302: { description: "Redirects to the app with the session cookie set" },
  },
});

export const betterAuthOpenAPIRegistry = registry;
