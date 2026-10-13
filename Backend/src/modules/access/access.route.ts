// src/modules/access/access.route.ts
import { Router } from "express";
import {
  consumeShareAccessController,
  getShareMetadataController,
  resumeDownloadController,
} from "./access.controller";
import { validateRequest } from "../../middleware/validateRequest";
import { resumeDownloadValidation } from "./access.validation";

export const accessRouter = Router();

accessRouter.get("/shares/:id", getShareMetadataController);

// GET /api/v1/public/shares/:id - Public Access & Consume Download Count (No Auth Required)
accessRouter.post("/shares/:id/download", consumeShareAccessController);

// POST /api/v1/public/shares/:id/download-url - Resume Download via grantToken (No Auth Required)
accessRouter.post(
  "/shares/:id/download-url",
  validateRequest(resumeDownloadValidation),
  resumeDownloadController,
);
