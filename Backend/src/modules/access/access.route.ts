// src/modules/access/access.route.ts
import { Router } from "express";
import { consumeShareAccessController, resumeDownloadController } from "./access.controller";
import { validateRequest } from "../../middleware/validateRequest";
import { resumeDownloadValidation } from "./access.validation";

export const accessRouter = Router();

// GET /api/v1/public/shares/:id - Public Access & Consume Download Count (No Auth Required)
accessRouter.get("/shares/:id", consumeShareAccessController);

// POST /api/v1/public/shares/:id/download-url - Resume Download via grantToken (No Auth Required)
accessRouter.post("/shares/:id/download-url", validateRequest(resumeDownloadValidation), resumeDownloadController);