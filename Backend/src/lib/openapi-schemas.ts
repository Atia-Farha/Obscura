// src/lib/openapi-schemas.ts
// Shared OpenAPI components used across all route registrations.
import { z } from "./openapi-bootstrap";

export const ErrorResponseSchema = z
  .object({
    success: z.boolean().openapi({ example: false }),
    statusCode: z.number().openapi({ example: 400 }),
    name: z.string().openapi({ example: "AppError" }),
    message: z.string().openapi({ example: "Invalid Request Payload" }),
  })
  .openapi("ErrorResponse");

// Generic envelope used by every success response (matches sendResponse shape).
export const ApiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T, name?: string) =>
  z
    .object({
      success: z.boolean().openapi({ example: true }),
      statusCode: z.number().openapi({ example: 200 }),
      message: z.string().openapi({ example: "OK" }),
      data: dataSchema,
    })
    .openapi(name ?? "ApiResponse");

// A couple of concrete shapes used by routes whose data is just a string or null.
export const MessageResponseDataSchema = z
  .object({
    message: z.string().openapi({ example: "Operation completed" }),
  })
  .openapi("MessageResponseData");
