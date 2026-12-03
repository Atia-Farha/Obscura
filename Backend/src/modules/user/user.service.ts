// src/modules/user/user.service.ts
import bcrypt from "bcrypt";
import { verifyPassword } from "better-auth/crypto";
import { prisma } from "../../lib/prisma";
import { AppError, ErrorCodes } from "../../lib/errors";
import { IUpdateProfileInput } from "./user.interface";
import { deleteObjectFromR2 } from "../../lib/r2";
import { config } from "../../config";
import { transporter } from "../../lib/auth";
import crypto from "crypto";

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
    throw new AppError(
      404,
      ErrorCodes.SHARE_NOT_FOUND,
      "User profile not found",
    );
  }

  return user;
}

// Update Profile Name
export async function updateMyProfileService(
  userId: string,
  data: IUpdateProfileInput,
) {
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

export async function requestDeleteAccountService(
  userId: string,
  password?: string,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      accounts: {
        where: { providerId: "credential" },
        select: { password: true },
      },
    },
  });
  if (!user)
    throw new AppError(404, ErrorCodes.SHARE_NOT_FOUND, "User not found");

  // Verify caller's current password
  const passwordHash = user.password || user.accounts?.[0]?.password;
  if (passwordHash) {
    if (!password) {
      throw new AppError(
        400,
        ErrorCodes.VALIDATION_FAILED,
        "Password is required to delete your account.",
      );
    }

    let passwordMatches = false;
    try {
      // 1. Better-Auth's native scrypt verification
      passwordMatches = await verifyPassword({ hash: passwordHash, password });
    } catch {
      passwordMatches = false;
    }

    // 2. Fallback to bcrypt (for legacy or seeded demo accounts)
    if (!passwordMatches) {
      try {
        passwordMatches = await bcrypt.compare(password, passwordHash);
      } catch {
        passwordMatches = false;
      }
    }

    if (!passwordMatches) {
      throw new AppError(403, ErrorCodes.FORBIDDEN, "Password is incorrect.");
    }
  }

  // Delete all user files from S3-compatible object storage
  const shares = await prisma.share.findMany({
    where: { userId },
    select: { objectKey: true },
  });
  for (const s of shares) {
    deleteObjectFromR2(s.objectKey).catch(() => {});
  }

  // Delete user from database (cascades to sessions, accounts, shares, subscriptions)
  await prisma.user.delete({ where: { id: userId } });

  return {
    message:
      "Your account and all associated files have been permanently deleted.",
  };
}

export async function confirmDeleteAccountService(
  userId: string,
  token: string,
) {
  const record = await prisma.verification.findFirst({
    where: {
      identifier: `delete-account:${userId}`,
      value: token,
      expiresAt: { gt: new Date() },
    },
  });

  if (!record) {
    throw new AppError(
      400,
      ErrorCodes.VALIDATION_FAILED,
      "Invalid or expired deletion link.",
    );
  }

  const shares = await prisma.share.findMany({
    where: { userId },
    select: { objectKey: true },
  });
  for (const s of shares) {
    deleteObjectFromR2(s.objectKey).catch(() => {});
  }

  await prisma.user.delete({ where: { id: userId } });
  await prisma.verification.delete({ where: { id: record.id } });

  return {
    message:
      "Your account and all associated files have been permanently deleted.",
  };
}
