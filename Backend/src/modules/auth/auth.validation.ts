import { z } from "zod";

export const signUpValidation = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.email("Invalid email format"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const signInValidation = z.object({
  email: z.email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordValidation = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
  revokeOtherSessions: z.boolean().optional(),
});

export const resetPasswordValidation = z.object({
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
  token: z.string().min(1, "Token is required"),
});
