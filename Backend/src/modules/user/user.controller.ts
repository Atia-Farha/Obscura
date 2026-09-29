// src/modules/user/user.controller.ts
import { Request, Response } from "express";
import {
  getMyProfileService,
  updateMyProfileService,
  deleteMyAccountService,
} from "./user.service";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";

export const getMyProfileController = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const result = await getMyProfileService(userId);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Profile fetched successfully",
    data: result,
  });
});

export const updateMyProfileController = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const result = await updateMyProfileService(userId, req.body);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Profile updated successfully",
    data: result,
  });
});

export const deleteMyAccountController = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const result = await deleteMyAccountService(userId);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Account deleted successfully",
    data: result,
  });
});