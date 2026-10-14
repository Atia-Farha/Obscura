// src/modules/user/user.service.ts
import bcrypt from "bcrypt";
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
  password: string,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, password: true },
  });
  if (!user)
    throw new AppError(404, ErrorCodes.SHARE_NOT_FOUND, "User not found");

  // Verify the caller's current password before issuing a deletion link.
  // better-auth stores credentials as a bcrypt hash on User.password; some
  // accounts (e.g. social-only) may have no local password, in which case
  // the existing better-auth session alone is the proof of identity.
  if (user.password) {
    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      throw new AppError(
        403,
        ErrorCodes.FORBIDDEN,
        "Password is incorrect.",
      );
    }
  }

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // ১৫ মিনিট মেয়াদ

  await prisma.verification.create({
    data: {
      identifier: `delete-account:${userId}`,
      value: token,
      expiresAt,
    },
  });

  const backendBase =
    process.env.BETTER_AUTH_URL || "https://obscura-backend-olive.vercel.app";
  const confirmUrl = `${backendBase}/api/v1/user/delete-confirm?token=${token}&userId=${userId}`;

  await transporter.sendMail({
    from: `"Obscura Security" <${process.env.SMTP_USER}>`,
    to: user.email,
    subject: "Confirm Account Deletion - Obscura",
    html: `
      <h2>Delete Obscura Account</h2>
      <p>Hello ${user.name || "User"}, you requested to permanently delete your account.</p>
      <p>If you are sure, please click the button below within 15 minutes to permanently wipe your account and all data:</p>
      <p style="margin: 25px 0;">
        <a href="${confirmUrl}" style="background-color: #ef4444; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Permanently Delete My Account</a>
      </p>
      <p style="margin-top:20px;color:#888;font-size:12px;">If you didn't request this, you can safely ignore this email. Your account remains secure.</p>
    `,
  });

  return { message: "Confirmation link sent to your email" };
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
