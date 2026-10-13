// src/modules/access/access.controller.ts
import { Request, Response } from "express";
import {
  consumeShareAccessService,
  getShareMetadataService,
  resumeDownloadService,
} from "./access.service";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";

export const getShareMetadataController = catchAsync(
  async (req: Request, res: Response) => {
    const shareId = req.params.id;
    const result = await getShareMetadataService(shareId as string);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Share metadata retrieved",
      data: result,
    });
  },
);


export const consumeShareAccessController = catchAsync(
  async (req: Request, res: Response) => {
    const shareId = req.params.id;
    const result = await consumeShareAccessService(shareId as string);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Download access granted",
      data: result,
    });
  },
);

export const resumeDownloadController = catchAsync(
  async (req: Request, res: Response) => {
    const shareId = req.params.id;
    const { grantToken } = req.body;
    const result = await resumeDownloadService(shareId as string, grantToken);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Download URL refreshed successfully",
      data: result,
    });
  },
);
