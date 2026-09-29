// src/modules/user/user.route.ts
import { Router } from "express";
import {
  getMyProfileController,
  updateMyProfileController,
  deleteMyAccountController,
} from "./user.controller";
import { auth } from "../../middleware/auth";
import { validateRequest } from "../../middleware/validateRequest";
import { updateProfileValidation } from "./user.validation";

export const userRouter = Router();

userRouter.get("/me", auth(), getMyProfileController);

userRouter.patch(
  "/me",
  auth(),
  validateRequest(updateProfileValidation),
  updateMyProfileController
);

userRouter.delete("/me", auth(), deleteMyAccountController);