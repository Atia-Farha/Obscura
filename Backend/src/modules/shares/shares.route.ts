// src/modules/shares/shares.routes.ts
import { Router } from "express";
import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import {
  createShareController,
  completeShareController,
  getUserSharesController,
  revokeShareController,
} from "./shares.controller";
import { auth } from "../../middleware/authUser";
import { validateRequest } from "../../middleware/validateRequest";
import {
  createShareValidation,
  completeShareValidation,
  shareIdParamValidation,
} from "./shares.validation";
import { ErrorResponseSchema } from "../../lib/openapi-schemas";

export const shareRouter = Router();
const registry = new OpenAPIRegistry();
const cookieAuth = [{ cookieAuth: [] }];

registry.registerPath({
  method: "post",
  path: "/api/v1/shares",
  tags: ["Shares"],
  summary: "Initiate Share & Get Presigned Upload URLs",
  security: cookieAuth,
  request: { body: { content: { "application/json": { schema: createShareValidation } } } },
  responses: {
    201: { description: "Share initiated and presigned PUT URLs generated" },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
shareRouter.post(
  "/",
  auth(),
  validateRequest({ body: createShareValidation }),
  createShareController,
);

registry.registerPath({
  method: "post",
  path: "/api/v1/shares/{id}/complete",
  tags: ["Shares"],
  summary: "Complete Multipart Upload",
  security: cookieAuth,
  request: {
    params: shareIdParamValidation,
    body: { content: { "application/json": { schema: completeShareValidation } } },
  },
  responses: {
    200: { description: "Share completed and activated" },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
shareRouter.post(
  "/:id/complete",
  auth(),
  validateRequest({ body: completeShareValidation, params: shareIdParamValidation }),
  completeShareController,
);

registry.registerPath({
  method: "get",
  path: "/api/v1/shares",
  tags: ["Shares"],
  summary: "List Active User Shares",
  security: cookieAuth,
  responses: {
    200: { description: "List of active user shares" },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
shareRouter.get("/", auth(), getUserSharesController);

registry.registerPath({
  method: "post",
  path: "/api/v1/shares/{id}/revoke",
  tags: ["Shares"],
  summary: "Revoke Active Share Link",
  security: cookieAuth,
  request: { params: shareIdParamValidation },
  responses: {
    200: { description: "Share revoked and object deleted" },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
shareRouter.post(
  "/:id/revoke",
  auth(),
  validateRequest({ params: shareIdParamValidation }),
  revokeShareController,
);

export const sharesOpenAPIRegistry = registry;
