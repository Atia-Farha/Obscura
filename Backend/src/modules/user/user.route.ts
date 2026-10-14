import { Router } from "express";
import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import {
  getMyProfileController,
  updateMyProfileController,
  requestDeleteAccountController,
  confirmDeleteAccountController,
} from "./user.controller";
import { auth } from "../../middleware/authUser";
import { validateRequest } from "../../middleware/validateRequest";
import {
  updateProfileValidation,
  deleteAccountConfirmQueryValidation,
  requestDeleteAccountValidation,
} from "./user.validation";
import { ApiResponseSchema, ErrorResponseSchema } from "../../lib/openapi-schemas";
import { z } from "../../lib/openapi-bootstrap";

export const userRouter = Router();
const registry = new OpenAPIRegistry();

const cookieAuth = [{ cookieAuth: [] }];

registry.registerPath({
  method: "get",
  path: "/api/v1/user/me",
  tags: ["User Profile"],
  summary: "Get Logged-in User Profile",
  security: cookieAuth,
  responses: {
    200: {
      description: "User profile retrieved successfully",
      content: {
        "application/json": {
          schema: ApiResponseSchema(
            z.object({
              id: z.string(),
              email: z.string().email(),
              name: z.string().nullable(),
              role: z.string(),
              emailVerified: z.boolean(),
              createdAt: z.string(),
            }).openapi("UserProfile"),
          ),
        },
      },
    },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
userRouter.get("/me", auth(), getMyProfileController);

registry.registerPath({
  method: "patch",
  path: "/api/v1/user/me",
  tags: ["User Profile"],
  summary: "Update Profile Name",
  security: cookieAuth,
  request: {
    body: {
      content: { "application/json": { schema: updateProfileValidation } },
    },
  },
  responses: {
    200: { description: "Profile updated successfully" },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
userRouter.patch(
  "/me",
  auth(),
  validateRequest({ body: updateProfileValidation }),
  updateMyProfileController,
);

registry.registerPath({
  method: "delete",
  path: "/api/v1/user/me",
  tags: ["User Profile"],
  summary: "Delete User Account (request confirmation email)",
  description:
    "Requires the user's current password as a confirmation step. On success, sends a confirmation email; the actual account deletion is performed by the user clicking the email link.",
  security: cookieAuth,
  request: {
    body: {
      content: { "application/json": { schema: requestDeleteAccountValidation } },
    },
  },
  responses: {
    200: { description: "Deletion confirmation email sent" },
    401: { description: "Unauthorized", content: { "application/json": { schema: ErrorResponseSchema } } },
    403: { description: "Password incorrect", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
userRouter.delete(
  "/me",
  auth(),
  validateRequest({ body: requestDeleteAccountValidation }),
  requestDeleteAccountController,
);

registry.registerPath({
  method: "get",
  path: "/api/v1/user/delete-confirm",
  tags: ["User Profile"],
  summary: "Confirm Account Deletion via Email Link",
  request: {
    query: deleteAccountConfirmQueryValidation,
  },
  responses: {
    302: { description: "Redirects to /login?accountDeleted=true" },
    400: { description: "Invalid or expired token", content: { "application/json": { schema: ErrorResponseSchema } } },
  },
});
userRouter.get(
  "/delete-confirm",
  validateRequest({ query: deleteAccountConfirmQueryValidation }),
  confirmDeleteAccountController,
);

export const userOpenAPIRegistry = registry;
