// src/modules/user/user.validation.ts
import { z } from "zod";

export const updateProfileValidation = z.object({
  name: z.string().min(2).max(50).optional(),
});