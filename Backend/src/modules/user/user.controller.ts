import { Request, Response } from "express";
import {
  getMyProfileService,
  updateMyProfileService,
  requestDeleteAccountService,
  confirmDeleteAccountService,
} from "./user.service";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { config } from "../../config";

export const getMyProfileController = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const result = await getMyProfileService(userId);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Profile fetched successfully",
      data: result,
    });
  },
);

export const updateMyProfileController = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const result = await updateMyProfileService(userId, req.body);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Profile updated successfully",
      data: result,
    });
  },
);

export const requestDeleteAccountController = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { password } = req.body as { password: string };
    const result = await requestDeleteAccountService(userId, password);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Deletion confirmation email sent",
      data: result,
    });
  },
);

export const confirmDeleteAccountController = catchAsync(
  async (req: Request, res: Response) => {
    const { userId, token } = req.query as { userId: string; token: string };
    await confirmDeleteAccountService(userId, token);
    res.redirect(`${config.app_url}/login?accountDeleted=true`);
  },
);
