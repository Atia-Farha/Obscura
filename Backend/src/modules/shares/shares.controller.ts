// src/modules/shares/shares.controller.ts
import { Request, Response } from "express";
import {
  createShareService,
  completeShareService,
  getUserSharesService,
  revokeShareService,
} from "./shares.service";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";

export const createShareController = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const result = await createShareService(userId, req.body);
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Share upload initiated successfully",
    data: result,
  });
});

export const completeShareController = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const shareId = req.params.id;
  const result = await completeShareService(userId, shareId as string, req.body);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Share upload completed and active",
    data: result,
  });
});

export const getUserSharesController = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const result = await getUserSharesService(userId);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Shares fetched successfully",
    data: result,
  });
});

export const revokeShareController = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const shareId = req.params.id;
  const result = await revokeShareService(userId, shareId as string);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Share link revoked successfully",
    data: result,
  });
});