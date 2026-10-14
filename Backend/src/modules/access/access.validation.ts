// src/modules/access/access.validation.ts
import { z } from "../../lib/openapi-bootstrap";

export const resumeDownloadValidation = z
  .object({
    grantToken: z
      .string()
      .min(1)
      .openapi({
        description: "JWT issued when the share was first consumed",
        example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      }),
  })
  .openapi("ResumeDownloadRequest", {
    description: "Resume a download by exchanging a previously issued grant token.",
  });
