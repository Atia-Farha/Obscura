// src/config/swagger.ts
import swaggerUi from "swagger-ui-express";
import { Express } from "express";

const swaggerDocument = {
  openapi: "3.0.0",
  info: {
    title: "Obscura API Documentation",
    version: "1.0.0",
    description: "Zero-Knowledge-Oriented Encrypted File Sharing REST API Specification",
  },
  servers: [
    {
      url: "http://localhost:4000",
      description: "Local Development Server",
    },
  ],
  paths: {
    "/health": {
      get: {
        summary: "Liveness Check",
        responses: {
          "200": { description: "Server is healthy" },
        },
      },
    },
    "/api/v1/shares": {
      post: {
        summary: "Initiate Share & Upload",
        description: "Validates tier limits, creates DRAFT share, returns presigned PUT URLs",
        responses: { "200": { description: "Presigned URLs generated" } },
      },
      get: {
        summary: "Get User Shares List",
        description: "Returns list of shares owned by the user",
        responses: { "200": { description: "Shares list" } },
      },
    },
  },
};

export function setupSwagger(app: Express) {
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}