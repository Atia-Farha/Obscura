import swaggerUi from "swagger-ui-express";
import { Express } from "express";

const swaggerDocument = {
  openapi: "3.0.0",
  info: {
    title: "Obscura API Documentation",
    version: "1.0.0",
    description:
      "Zero-Knowledge-Oriented Encrypted File Sharing REST API Specification for Obscura System",
  },
  servers: [
    {
      url: process.env.BETTER_AUTH_URL || "https://obscura-backend-olive.vercel.app",
      description: "Production Server",
    },
    {
      url: "http://localhost:4000",
      description: "Local Development Server",
    },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "better-auth.session_token",
        description: "Better Auth Session Cookie Authentication",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          statusCode: { type: "number", example: 400 },
          name: { type: "string", example: "AppError" },
          message: { type: "string", example: "Invalid Request Payload" },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "Liveness & Health Check",
        responses: {
          "200": { description: "Server is online and healthy" },
        },
      },
    },
    "/api/v1/auth/register": {
      post: {
        tags: ["Authentication V1"],
        summary: "Custom Register Email & Password (sendResponse)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password", "name"],
                properties: {
                  email: { type: "string", example: "user@example.com" },
                  password: { type: "string", example: "UserPassword123!" },
                  name: { type: "string", example: "Mahir Ashhab" },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "User registered successfully with sendResponse wrapper" },
        },
      },
    },
    "/api/v1/auth/login": {
      post: {
        tags: ["Authentication V1"],
        summary: "Custom Login Email & Password (sendResponse)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", example: "user@example.com" },
                  password: { type: "string", example: "UserPassword123!" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Logged in successfully with sendResponse wrapper" },
        },
      },
    },
    "/api/v1/auth/session": {
      get: {
        tags: ["Authentication V1"],
        summary: "Get Current Active Session Profile",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "Active session profile data" },
        },
      },
    },
    "/api/v1/auth/logout": {
      post: {
        tags: ["Authentication V1"],
        summary: "Logout Current User Session",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "Logged out successfully" },
        },
      },
    },
    "/api/auth/sign-up/email": {
      post: {
        tags: ["Authentication"],
        summary: "Register Email & Password",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password", "name"],
                properties: {
                  email: { type: "string", example: "user@example.com" },
                  password: { type: "string", example: "UserPassword123!" },
                  name: { type: "string", example: "Mahir Ashhab" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "User registered successfully" },
        },
      },
    },
    "/api/auth/sign-in/email": {
      post: {
        tags: ["Authentication"],
        summary: "Login Email & Password",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", example: "user@example.com" },
                  password: { type: "string", example: "UserPassword123!" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Logged in successfully, session cookie set" },
        },
      },
    },
    "/api/auth/forget-password": {
      post: {
        tags: ["Authentication"],
        summary: "Request Password Reset Email",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "redirectTo"],
                properties: {
                  email: { type: "string", example: "user@example.com" },
                  redirectTo: { type: "string", example: "http://localhost:3000/reset-password" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Password reset link sent to email" },
        },
      },
    },
    "/api/auth/reset-password": {
      post: {
        tags: ["Authentication"],
        summary: "Reset Password using Token",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["newPassword", "token"],
                properties: {
                  newPassword: { type: "string", example: "NewSecretPassword123!" },
                  token: { type: "string", example: "RESET_TOKEN_FROM_EMAIL" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Password reset successfully" },
        },
      },
    },
    "/api/auth/change-password": {
      post: {
        tags: ["Authentication"],
        summary: "Change Password (Logged In)",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["currentPassword", "newPassword"],
                properties: {
                  currentPassword: { type: "string", example: "UserPassword123!" },
                  newPassword: { type: "string", example: "NewSecretPassword123!" },
                  revokeOtherSessions: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Password changed successfully" },
        },
      },
    },
    "/api/auth/send-verification-email": {
      post: {
        tags: ["Authentication"],
        summary: "Send Email Verification Link",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "callbackURL"],
                properties: {
                  email: { type: "string", example: "user@example.com" },
                  callbackURL: { type: "string", example: "http://localhost:3000/dashboard" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Verification email sent successfully" },
        },
      },
    },
    "/api/auth/verify-email": {
      get: {
        tags: ["Authentication"],
        summary: "Verify Email using Token",
        parameters: [
          {
            name: "token",
            in: "query",
            required: true,
            schema: { type: "string" },
            description: "Verification token from email link",
          },
        ],
        responses: {
          "200": { description: "Email verified successfully" },
        },
      },
    },
    "/api/auth/change-email": {
      post: {
        tags: ["Authentication"],
        summary: "Request Email Change",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["newEmail", "callbackURL"],
                properties: {
                  newEmail: { type: "string", example: "newemail@example.com" },
                  callbackURL: { type: "string", example: "http://localhost:3000/dashboard" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Email change verification link sent" },
        },
      },
    },
    "/api/auth/get-session": {
      get: {
        tags: ["Authentication"],
        summary: "Get Current Active Session",
        responses: {
          "200": { description: "Current active session data" },
        },
      },
    },
    "/api/auth/sign-out": {
      post: {
        tags: ["Authentication"],
        summary: "Logout Current Session",
        responses: {
          "200": { description: "Logged out successfully" },
        },
      },
    },
    "/api/v1/user/me": {
      get: {
        tags: ["User Profile"],
        summary: "Get Logged-in User Profile",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "User profile retrieved successfully" },
          "401": { description: "Unauthorized" },
        },
      },
      patch: {
        tags: ["User Profile"],
        summary: "Update Profile Name",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: { name: { type: "string", example: "Mahir Ashhab" } },
              },
            },
          },
        },
        responses: {
          "200": { description: "Profile updated successfully" },
        },
      },
      delete: {
        tags: ["User Profile"],
        summary: "Delete User Account & Clean R2 Objects",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "Account and associated data deleted" },
        },
      },
    },
    "/api/v1/shares": {
      post: {
        tags: ["Shares"],
        summary: "Initiate Share & Get Presigned Upload URLs",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["fileCount", "expectedSize", "expiryHours"],
                properties: {
                  fileCount: { type: "number", example: 1 },
                  expectedSize: { type: "number", example: 10485760 },
                  expiryHours: { type: "number", example: 12 },
                  maxUses: { type: "number", nullable: true, example: 5 },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Share initiated and presigned PUT URLs generated" },
        },
      },
      get: {
        tags: ["Shares"],
        summary: "List Active User Shares",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "List of active user shares" },
        },
      },
    },
    "/api/v1/shares/{id}/complete": {
      post: {
        tags: ["Shares"],
        summary: "Complete Multipart Upload",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "Share ID",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["objectSize", "parts"],
                properties: {
                  objectSize: { type: "number", example: 10485760 },
                  parts: {
                    type: "array",
                    items: {
                      type: "object",
                      required: ["PartNumber", "ETag"],
                      properties: {
                        PartNumber: { type: "number", example: 1 },
                        ETag: { type: "string", example: "b044913645bb045d0b6a933fb1283c18" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Share completed and activated" },
        },
      },
    },
    "/api/v1/shares/{id}/revoke": {
      post: {
        tags: ["Shares"],
        summary: "Revoke Active Share Link",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "Share revoked and object deleted" },
        },
      },
    },
    "/api/v1/public/shares/{id}": {
      get: {
        tags: ["Public Access"],
        summary: "Public Share Access & Consume Usage Count",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "Share ID",
          },
        ],
        responses: {
          "200": { description: "Returns metadata, presigned download URL and grantToken" },
        },
      },
    },
    "/api/v1/public/shares/{id}/download-url": {
      post: {
        tags: ["Public Access"],
        summary: "Resume Download URL via grantToken",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["grantToken"],
                properties: {
                  grantToken: { type: "string", example: "YOUR_JWT_GRANT_TOKEN_HERE" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Fresh Presigned Download URL re-issued" },
        },
      },
    },
    "/api/v1/subscriptions/tier": {
      get: {
        tags: ["Subscriptions"],
        summary: "Get User Tier & Storage Limits",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "User tier and active limits" },
        },
      },
    },
    "/api/v1/subscriptions/checkout": {
      post: {
        tags: ["Subscriptions"],
        summary: "Create Stripe PRO Checkout Session URL",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: { plan: { type: "string", example: "PRO" } },
              },
            },
          },
        },
        responses: {
          "200": { description: "Stripe Checkout URL created" },
        },
      },
    },
    "/api/v1/subscriptions/portal": {
      post: {
        tags: ["Subscriptions"],
        summary: "Create Stripe Customer Portal URL",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "Stripe Customer Portal URL created" },
        },
      },
    },
  },
};

export function setupSwagger(app: Express) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Obscura API Documentation</title>
  <link rel="stylesheet" type="text/css" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.8/swagger-ui.min.css" />
  <link rel="icon" type="image/png" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.8/favicon-32x32.png" sizes="32x32" />
  <link rel="icon" type="image/png" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.8/favicon-16x16.png" sizes="16x16" />
  <style>
    html { box-sizing: border-box; overflow-y: scroll; }
    *, *:before, *:after { box-sizing: inherit; }
    body { margin: 0; background: #fafafa; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.8/swagger-ui-bundle.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.8/swagger-ui-standalone-preset.min.js"></script>
  <script>
    window.onload = function() {
      const spec = ${JSON.stringify(swaggerDocument)};
      window.ui = SwaggerUIBundle({
        spec: spec,
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset
        ],
        plugins: [
          SwaggerUIBundle.plugins.DownloadUrl
        ],
        layout: "StandaloneLayout"
      });
    };
  </script>
</body>
</html>`;

  app.get("/docs", (req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.send(html);
  });
}