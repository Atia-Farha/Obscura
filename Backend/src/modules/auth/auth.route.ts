import { Router } from "express";
import {
  signUpController,
  signInController,
  signOutController,
  getSessionController,
  forgetPasswordController,
  resetPasswordController,
  changePasswordController,
  changeEmailController,
  sendVerificationEmailController,
} from "./auth.controller";
import { validateRequest } from "../../middleware/validateRequest";
import {
  signUpValidation,
  signInValidation,
  changePasswordValidation,
  resetPasswordValidation,
} from "./auth.validation";
import { auth } from "../../middleware/authUser";

export const authRouter = Router();

// Public Routes (No Auth Needed)
authRouter.post("/register", validateRequest(signUpValidation), signUpController);
authRouter.post("/login", validateRequest(signInValidation), signInController);
authRouter.post("/forget-password", forgetPasswordController);
authRouter.post("/reset-password", validateRequest(resetPasswordValidation), resetPasswordController);
authRouter.post("/resend-verification", sendVerificationEmailController);

// Authenticated Routes (Requires Active Login Session)
authRouter.get("/session", auth(), getSessionController);
authRouter.post("/change-password", auth(), validateRequest(changePasswordValidation), changePasswordController);
authRouter.post("/change-email", auth(), changeEmailController);
authRouter.post("/logout", auth(), signOutController);