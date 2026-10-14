// src/modules/shares/shares.validation.ts
import { z } from "../../lib/openapi-bootstrap";

export const createShareValidation = z
  .object({
    fileCount: z
      .number()
      .int()
      .min(1)
      .max(500)
      .openapi({ description: "Number of files in the share", example: 1 }),
    expectedSize: z
      .number()
      .positive()
      .openapi({ description: "Expected total size in bytes", example: 10485760 }),
    expiryHours: z
      .number()
      .positive()
      .openapi({ description: "Hours until the share expires", example: 12 }),
    maxUses: z
      .number()
      .int()
      .positive()
      .nullable()
      .openapi({ description: "Optional max number of downloads (null = unlimited)", example: 5 }),
  })
  .openapi("CreateShareRequest", {
    description: "Initiate a share and receive presigned upload URLs.",
  });

export const completeShareValidation = z
  .object({
    parts: z
      .array(
        z.object({
          PartNumber: z
            .number()
            .int()
            .positive()
            .openapi({ description: "Multipart part number", example: 1 }),
          ETag: z
            .string()
            .min(1)
            .openapi({ description: "ETag returned by the multipart upload", example: "b044913645bb045d0b6a933fb1283c18" }),
        }),
      )
      .openapi({ description: "Array of completed multipart parts" }),
    objectSize: z
      .number()
      .positive()
      .openapi({ description: "Total object size in bytes", example: 10485760 }),
  })
  .openapi("CompleteShareRequest", {
    description: "Finalize a multipart upload and activate the share.",
  });

export const shareIdParamValidation = z
  .object({
    id: z
      .string()
      .min(1)
      .openapi({ description: "Share ID", example: "shr_abc123" }),
  })
  .openapi("ShareIdParam", { description: "Path parameter for a share." });
