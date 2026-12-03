// src/lib/openapi.ts
// Aggregates all per-module OpenAPI registries and emits the final OpenAPI 3.1 spec.
import { OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import type { OpenAPIObject } from "openapi3-ts/oas31";
import { userOpenAPIRegistry } from "../modules/user/user.route";
import { sharesOpenAPIRegistry } from "../modules/shares/shares.route";
import { accessOpenAPIRegistry } from "../modules/access/access.route";
import { subscriptionOpenAPIRegistry } from "../modules/subscriptions/subscription.route";
import { betterAuthOpenAPIRegistry } from "./better-auth-openapi";

const registries = [
  userOpenAPIRegistry,
  sharesOpenAPIRegistry,
  accessOpenAPIRegistry,
  subscriptionOpenAPIRegistry,
  betterAuthOpenAPIRegistry,
];

const generator = new OpenApiGeneratorV31(registries.flatMap((r) => r.definitions));

export const openApiDocument: OpenAPIObject = generator.generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Obscura API Documentation",
    version: "1.0.0",
    description:
      "Zero-Knowledge Oriented Encrypted File Sharing REST API Specification for Obscura System",
  },
  servers: [
    {
      url: process.env.BETTER_AUTH_URL || "https://obscura-backend-olive.vercel.app",
      description: "Production Server",
    },
    { url: "http://localhost:4000", description: "Local Development Server" },
  ],
});
