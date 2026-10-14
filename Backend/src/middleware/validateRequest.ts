// src/middleware/validateRequest.ts
import type z from "zod";
import { catchAsync } from "../utils/catchAsync";
import type { NextFunction, Request, Response } from "express";

export type ValidateRequestSchemas = {
  body?: z.ZodTypeAny;
  query?: z.ZodTypeAny;
  params?: z.ZodTypeAny;
};

const safeValidate = (
  label: string,
  schema: z.ZodTypeAny,
  value: unknown,
): unknown => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(
      result.error.issues[0]?.message || `Invalid ${label} payload`,
    );
  }
  return result.data;
};

export const validateRequest = (schemas: ValidateRequestSchemas) => {
  return catchAsync(async (req: Request, _res: Response, next: NextFunction) => {
    if (schemas.body) {
      req.body = safeValidate("request body", schemas.body, req.body ?? {});
    }
    if (schemas.query) {
      req.query = safeValidate("query parameters", schemas.query, req.query) as Request["query"];
    }
    if (schemas.params) {
      req.params = safeValidate("path parameters", schemas.params, req.params) as Request["params"];
    }
    next();
  });
};
