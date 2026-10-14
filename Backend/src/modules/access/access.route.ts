// src/modules/access/access.route.ts
import { Router } from "express";
import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import {
  consumeShareAccessController,
  getShareMetadataController,
  resumeDownloadController,
} from "./access.controller";
import { validateRequest } from "../../middleware/validateRequest";
import { resumeDownloadValidation } from "./access.validation";
import { shareIdParamValidation } from "../shares/shares.validation";
import { ErrorResponseSchema } from "../../lib/openapi-schemas";

export const accessRouter = Router();
const registry = new OpenAPIRegistry();

registry.registerPath({
  method: "get",
  path: "/api/v1/public/shares/{id}",
  tags: ["Public Access"],
  summary: "Get Share Metadata (Public)",
  request: { params: shareIdParamValidation },
  responses: {
    200: { description: "Share metadata returned (does not consume a use)" },
    404: { description: "Share not found or expired", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
accessRouter.get(
  "/shares/:id",
  validateRequest({ params: shareIdParamValidation }),
  getShareMetadataController,
);

registry.registerPath({
  method: "post",
  path: "/api/v1/public/shares/{id}/download",
  tags: ["Public Access"],
  summary: "Consume Share & Issue grantToken",
  request: { params: shareIdParamValidation },
  responses: {
    200: { description: "Presigned download URL and grantToken returned; usage count decremented" },
    404: { description: "Share not found", content: { "application/json": { schema: ErrorResponseSchema } } },
    410: { description: "Share expired or max uses reached", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
accessRouter.post(
  "/shares/:id/download",
  validateRequest({ params: shareIdParamValidation }),
  consumeShareAccessController,
);

registry.registerPath({
  method: "post",
  path: "/api/v1/public/shares/{id}/download-url",
  tags: ["Public Access"],
  summary: "Resume Download URL via grantToken",
  request: {
    params: shareIdParamValidation,
    body: { content: { "application/json": { schema: resumeDownloadValidation } } },
  },
  responses: {
    200: { description: "Fresh presigned download URL re-issued" },
    401: { description: "Invalid grant token", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
accessRouter.post(
  "/shares/:id/download-url",
  validateRequest({
    body: resumeDownloadValidation,
    params: shareIdParamValidation,
  }),
  resumeDownloadController,
);

export const accessOpenAPIRegistry = registry;
