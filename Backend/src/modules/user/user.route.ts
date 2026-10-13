import { Router } from "express";
import {
  getMyProfileController,
  updateMyProfileController,
  requestDeleteAccountController,
  confirmDeleteAccountController,
} from "./user.controller";
import { auth } from "../../middleware/authUser";
import { validateRequest } from "../../middleware/validateRequest";
import { updateProfileValidation } from "./user.validation";

export const userRouter = Router();

userRouter.get("/me", auth(), getMyProfileController);
userRouter.patch("/me", auth(), validateRequest(updateProfileValidation), updateMyProfileController);

userRouter.delete("/me", auth(), requestDeleteAccountController);

userRouter.get("/delete-confirm", confirmDeleteAccountController);