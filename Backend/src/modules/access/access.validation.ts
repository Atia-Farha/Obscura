// src/modules/access/access.validation.ts
import { z } from "zod";

export const resumeDownloadValidation = z.object({
  grantToken: z.string().min(1),
});