// src/modules/shares/shares.routes.ts
import { Router } from "express";
import {
  createShareController,
  completeShareController,
  getUserSharesController,
  revokeShareController,
} from "./shares.controller";
import { auth } from "../../middleware/authUser";
import { validateRequest } from "../../middleware/validateRequest";
import { createShareValidation, completeShareValidation } from "./shares.validation";

export const shareRouter = Router();

// POST /api/v1/shares - Create Share
shareRouter.post(
  "/",
  auth(),
  validateRequest(createShareValidation),
  createShareController
);

// POST /api/v1/shares/:id/complete - Complete Upload
shareRouter.post(
  "/:id/complete",
  auth(),
  validateRequest(completeShareValidation),
  completeShareController
);

// GET /api/v1/shares - Get User Shares List
shareRouter.get("/", auth(), getUserSharesController);

// POST /api/v1/shares/:id/revoke - Revoke Share Link
shareRouter.post("/:id/revoke", auth(), revokeShareController);