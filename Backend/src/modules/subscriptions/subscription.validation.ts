import { z } from "zod";

export const subscriptionValidation = {
  createCheckoutSchema: z.object({
    body: z.object({
      redirectUrl: z.string().url().optional(),
    }),
  }),
};