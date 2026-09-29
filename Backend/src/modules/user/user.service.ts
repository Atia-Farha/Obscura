// src/modules/user/user.service.ts
import { prisma } from "../../lib/prisma";
import { AppError, ErrorCodes } from "../../lib/errors";
import { IUpdateProfileInput } from "./user.interface";
import { deleteObjectFromR2 } from "../../lib/r2";

// Get My Profile
export async function getMyProfileService(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      emailVerified: true,
      createdAt: true,
      subscription: true,
    },
  });

  if (!user) {
    throw new AppError(404, ErrorCodes.SHARE_NOT_FOUND, "User profile not found");
  }

  return user;
}

// Update Profile Name
export async function updateMyProfileService(userId: string, data: IUpdateProfileInput) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      name: data.name,
    },
    select: {
      id: true,
      name: true,
      email: true,
      updatedAt: true,
    },
  });

  return updated;
}

// Delete My Account & Cleanup Files
export async function deleteMyAccountService(userId: string) {
  const shares = await prisma.share.findMany({
    where: { userId },
    select: { objectKey: true },
  });

  for (const share of shares) {
    deleteObjectFromR2(share.objectKey).catch(() => {});
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  return { message: "Account deleted successfully" };
}