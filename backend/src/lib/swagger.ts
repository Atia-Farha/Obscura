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
    },
    "/api/v1/user/update-profile": {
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
                properties: { name: { type: "string", example: "John Doe" } },
              },
            },
          },
        },
        responses: {
          "200": { description: "Profile updated successfully" },
        },
      },
    },
    "/api/v1/user/delete-account": {
      delete: {
        tags: ["User Profile"],
        summary: "Delete User Account & Clean R2 Objects",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "Account and files deleted successfully" },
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
                required: ["fileName", "fileSize"],
                properties: {
                  fileName: { type: "string", example: "encrypted_data.bin" },
                  fileSize: { type: "number", example: 10485760 },
                  maxExpiryHours: { type: "number", example: 12 },
                  maxUses: { type: "number", example: 5 },
                  password: { type: "string", example: "SecretPassword123!" },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Share initiated and presigned URLs generated" },
        },
      },
      get: {
        tags: ["Shares"],
        summary: "List Active User Shares",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "List of user shares" },
        },
      },
    },
    "/api/v1/shares/complete": {
      post: {
        tags: ["Shares"],
        summary: "Complete Multipart Upload",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["shareId", "uploadId", "parts"],
                properties: {
                  shareId: { type: "string" },
                  uploadId: { type: "string" },
                  parts: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        PartNumber: { type: "number" },
                        ETag: { type: "string" },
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
    "/api/v1/shares/{id}": {
      delete: {
        tags: ["Shares"],
        summary: "Revoke Active Share",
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
          "200": { description: "Share revoked and R2 file deleted" },
        },
      },
    },
    "/api/v1/public/share/{shareId}": {
      get: {
        tags: ["Public Access"],
        summary: "Get Public Share Metadata",
        parameters: [
          {
            name: "shareId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "Public Share details" },
        },
      },
    },
    "/api/v1/public/share/{shareId}/download": {
      post: {
        tags: ["Public Access"],
        summary: "Verify Password & Get Presigned Download URL",
        parameters: [
          {
            name: "shareId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  password: { type: "string", example: "SecretPassword123!" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Presigned Download URL generated" },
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
        responses: {
          "201": { description: "Stripe Checkout URL created" },
        },
      },
    },
    "/api/v1/subscriptions/portal": {
      post: {
        tags: ["Subscriptions"],
        summary: "Create Stripe Billing Customer Portal URL",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "Stripe Customer Portal URL created" },
        },
      },
    },
    "/api/v1/subscriptions/webhook": {
      post: {
        tags: ["Subscriptions"],
        summary: "Stripe Webhook Listener (Stripe Events)",
        responses: {
          "200": { description: "Webhook event processed" },
        },
      },
    },
  },
};

export function setupSwagger(app: Express) {
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}