import { z } from "../../lib/openapi-bootstrap";

export const subscriptionValidation = {
  createCheckoutSchema: z.object({
    body: z
      .object({
        redirectUrl: z
          .string()
          .url()
          .optional()
          .openapi({
            description: "Optional override URL to redirect to after checkout",
            example: "https://obscura-share.vercel.app/dashboard",
          }),
      })
      .openapi("CreateCheckoutRequest", {
        description: "Payload for creating a Stripe checkout session (reserved for future use).",
      }),
  }),
};
