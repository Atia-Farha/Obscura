// src/modules/shares/shares.validation.ts
import { z } from "zod";

export const createShareValidation = z.object({
  fileCount: z.number().int().min(1).max(500),
  expectedSize: z.number().positive(),
  expiryHours: z.number().positive(),
  maxUses: z.number().int().positive().nullable(),
});

export const completeShareValidation = z.object({
  parts: z.array(
    z.object({
      PartNumber: z.number().int().positive(),
      ETag: z.string().min(1),
    })
  ),
  objectSize: z.number().positive(),
});