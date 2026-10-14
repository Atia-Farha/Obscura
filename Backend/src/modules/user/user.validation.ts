// src/modules/user/user.validation.ts
import { z } from "../../lib/openapi-bootstrap";

export const updateProfileValidation = z
  .object({
    name: z
      .string()
      .min(2)
      .max(100)
      .optional()
      .openapi({ description: "Updated display name (2-100 characters)", example: "Mahir Ashhab" }),
  })
  .openapi("UpdateProfileRequest", {
    description: "Payload to update the authenticated user's profile.",
  });

export const deleteAccountConfirmQueryValidation = z
  .object({
    userId: z
      .string()
      .min(1)
      .openapi({ description: "User ID requesting deletion", example: "user_abc123" }),
    token: z
      .string()
      .min(1)
      .openapi({ description: "Opaque confirmation token sent in the deletion email" }),
  })
  .openapi("DeleteAccountConfirmQuery", {
    description: "Query parameters from the deletion confirmation email link.",
  });

export const requestDeleteAccountValidation = z
  .object({
    password: z
      .string()
      .min(1)
      .openapi({ description: "Current account password to confirm deletion", example: "UserPassword123!" }),
  })
  .openapi("RequestDeleteAccountRequest", {
    description: "Payload confirming account deletion with the user's current password.",
  });
