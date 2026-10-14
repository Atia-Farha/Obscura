import express from "express";
import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { auth } from "../../middleware/authUser";
import { subscriptionController } from "./subscription.controller";
import { ErrorResponseSchema } from "../../lib/openapi-schemas";
import { z } from "../../lib/openapi-bootstrap";

const router = express.Router();
const registry = new OpenAPIRegistry();
const cookieAuth = [{ cookieAuth: [] }];

registry.registerPath({
  method: "post",
  path: "/api/v1/subscriptions/webhook",
  tags: ["Subscriptions"],
  summary: "Stripe Webhook Receiver",
  description:
    "Receives Stripe events and updates the database user tier on payment. The body is a raw Stripe Event payload verified via the `stripe-signature` header — not validated by zod.",
  request: {
    headers: z.object({
      "stripe-signature": z
        .string()
        .min(1)
        .openapi({ description: "Stripe webhook signature header" }),
    }),
    body: {
      content: { "application/json": { schema: z.unknown() } },
    },
  },
  responses: {
    200: { description: "Event received" },
    400: { description: "Invalid signature", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  subscriptionController.handleWebhook,
);

registry.registerPath({
  method: "get",
  path: "/api/v1/subscriptions/tier",
  tags: ["Subscriptions"],
  summary: "Get User Tier & Storage Limits",
  security: cookieAuth,
  responses: {
    200: { description: "User tier and active limits" },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
router.get("/tier", auth(), subscriptionController.getMyTier);

registry.registerPath({
  method: "post",
  path: "/api/v1/subscriptions/checkout",
  tags: ["Subscriptions"],
  summary: "Create Stripe PRO Checkout Session URL",
  security: cookieAuth,
  responses: {
    201: { description: "Stripe Checkout URL created" },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
router.post("/checkout", auth(), subscriptionController.createCheckoutSession);

registry.registerPath({
  method: "post",
  path: "/api/v1/subscriptions/portal",
  tags: ["Subscriptions"],
  summary: "Create Stripe Customer Portal URL",
  security: cookieAuth,
  responses: {
    200: { description: "Stripe Customer Portal URL created" },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
router.post("/portal", auth(), subscriptionController.createPortalSession);

registry.registerPath({
  method: "post",
  path: "/api/v1/subscriptions/cancel",
  tags: ["Subscriptions"],
  summary: "Toggle Pro subscription auto-renewal",
  security: cookieAuth,
  request: {
    body: {
      content: {
        "application/json": {
          schema: z.object({
            cancel: z.boolean().optional().default(true),
          }) as any,
        },
      },
    },
  },
  responses: {
    200: { description: "Auto-renewal status updated successfully" },
    400: { description: "Bad request", content: { "application/json": { schema: ErrorResponseSchema } } },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
router.post("/cancel", auth(), subscriptionController.toggleAutoRenewal);

export const subscriptionRouter = router;
export const subscriptionOpenAPIRegistry = registry;
