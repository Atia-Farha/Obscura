import { Request, Response } from "express";
import httpStatus from "http-status";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../../lib/auth";
import { sendResponse } from "../../utils/sendResponse";

// ১. Sign Up / Register Controller
export const signUpController = async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  const result = await auth.api.signUpEmail({
    body: { name, email, password },
    headers: fromNodeHeaders(req.headers),
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message:
      "Registration successfully completed. Please check your email for verification link.",
    data: result,
  });
};

// ২. Sign In / Login Controller
export const signInController = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const result = await auth.api.signInEmail({
    body: { email, password },
    headers: fromNodeHeaders(req.headers),
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Log In successfully Done",
    data: result,
  });
};

// ৩. Sign Out / Logout Controller (Requires Session)
export const signOutController = async (req: Request, res: Response) => {
  await auth.api.signOut({
    headers: fromNodeHeaders(req.headers),
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Successfully logged out",
    data: null,
  });
};

// ৪. Get Current Active Session User
export const getSessionController = async (req: Request, res: Response) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Active user session retrieved successfully",
    data: session,
  });
};

// ৫. Forget Password (Request Reset Link)
export const forgetPasswordController = async (req: Request, res: Response) => {
  const { email, redirectTo } = req.body;

  const result = await auth.api.requestPasswordReset({
    body: { email, redirectTo },
    headers: fromNodeHeaders(req.headers),
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Password reset link sent to your email successfully",
    data: result,
  });
};

// ৬. Reset Password (Using Token from Email)
export const resetPasswordController = async (req: Request, res: Response) => {
  const { newPassword, token } = req.body;

  const result = await auth.api.resetPassword({
    body: { newPassword, token },
    headers: fromNodeHeaders(req.headers),
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message:
      "Password has been reset successfully. You can now log in with your new password.",
    data: result,
  });
};

// ৭. Change Password (Logged-In User)
export const changePasswordController = async (req: Request, res: Response) => {
  const { currentPassword, newPassword, revokeOtherSessions } = req.body;

  const result = await auth.api.changePassword({
    body: { currentPassword, newPassword, revokeOtherSessions },
    headers: fromNodeHeaders(req.headers),
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Password changed successfully",
    data: result,
  });
};

// ৮. Resend Verification Email
export const sendVerificationEmailController = async (
  req: Request,
  res: Response,
) => {
  const { email, callbackURL } = req.body;

  const result = await auth.api.sendVerificationEmail({
    body: { email, callbackURL },
    headers: fromNodeHeaders(req.headers),
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Verification email resent successfully",
    data: result,
  });
};


export const changeEmailController = async (req: Request, res: Response) => {
  const { newEmail, callbackURL } = req.body;

  const result = await auth.api.changeEmail({
    body: { newEmail, callbackURL },
    headers: fromNodeHeaders(req.headers),
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Verification link sent to your new email. Please verify to complete the change.",
    data: result,
  });
};