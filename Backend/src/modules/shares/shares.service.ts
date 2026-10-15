// src/modules/shares/shares.service.ts
import { prisma } from "../../lib/prisma";
import { customAlphabet } from "nanoid";
import { TIER_LIMITS } from "../../lib/tiers";
import { AppError, ErrorCodes } from "../../lib/errors";
import {
  createMultipartUpload,
  getPresignedPartUrl,
  completeMultipartUpload,
  verifyObjectExists,
  abortMultipartUpload,
  deleteObjectFromR2,
} from "../../lib/r2";
import { ICreateShareInput, ICompleteShareInput } from "./shares.interface";

const nanoid = customAlphabet(
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
  22,
);

export async function createShareService(
  userId: string,
  data: ICreateShareInput,
) {
  const sub = await prisma.subscription.findUnique({ where: { userId } });
  const isPro =
    sub?.plan === "PRO" &&
    (sub?.status === "active" || sub?.status === "canceling") &&
    (!sub?.periodEnd || sub?.periodEnd > new Date());
  const plan = isPro ? "PRO" : "FREE";
  const limits = (TIER_LIMITS[plan] || TIER_LIMITS.FREE)!;

  if (data.expectedSize > limits.maxShareSize) {
    throw new AppError(
      400,
      ErrorCodes.TIER_SIZE_EXCEEDED,
      `Share size exceeds your ${plan} tier limit`,
    );
  }
  if (data.expiryHours > limits.maxExpiryHours) {
    throw new AppError(
      400,
      ErrorCodes.TIER_EXPIRY_EXCEEDED,
      `Expiry exceeds your ${plan} tier limit`,
    );
  }

  const activeCount = await prisma.share.count({
    where: { userId, status: { in: ["ACTIVE", "UPLOADING"] } },
  });
  if (activeCount >= limits.maxActiveShares) {
    throw new AppError(
      400,
      ErrorCodes.TIER_ACTIVE_SHARES_EXCEEDED,
      `Active share limit reached ${limits.maxActiveShares} for your ${plan} tier`,
    );
  }

  const shareId = nanoid();
  const objectKey = `objects/${shareId}`;
  const expiresAt = new Date(Date.now() + data.expiryHours * 60 * 60 * 1000);

  const uploadId = await createMultipartUpload(objectKey);

  const partSize = 16 * 1024 * 1024;
  const totalParts = Math.ceil(data.expectedSize / partSize) || 1;
  const initialPartCount = Math.min(totalParts, 50);

  const partUrls: { partNumber: number; url: string }[] = [];
  for (let i = 1; i <= initialPartCount; i++) {
    const url = await getPresignedPartUrl(objectKey, uploadId, i);
    partUrls.push({ partNumber: i, url });
  }

  const share = await prisma.share.create({
    data: {
      id: shareId,
      userId,
      objectKey,
      uploadId,
      status: "UPLOADING",
      objectSize: BigInt(data.expectedSize),
      fileCount: data.fileCount,
      maxUses: data.maxUses,
      expiresAt,
    },
  });

  return { shareId: share.id, uploadId, partSize, partUrls, expiresAt };
}

export async function completeShareService(
  userId: string,
  shareId: string,
  data: ICompleteShareInput,
) {
  const share = await prisma.share.findFirst({
    where: { id: shareId, userId },
  });
  if (!share || !share.uploadId) {
    throw new AppError(
      404,
      ErrorCodes.SHARE_NOT_FOUND,
      "Share not found or upload already finalized",
    );
  }

  await completeMultipartUpload(share.objectKey, share.uploadId, data.parts);
  await verifyObjectExists(share.objectKey);

  const now = new Date();
  const durationMs = Math.max(0, share.expiresAt.getTime() - share.createdAt.getTime());
  const freshExpiresAt = new Date(now.getTime() + durationMs);

  const updated = await prisma.share.update({
    where: { id: shareId },
    data: {
      status: "ACTIVE",
      uploadId: null,
      objectSize: BigInt(data.objectSize),
      activatedAt: now,
      expiresAt: freshExpiresAt,
    },
  });

  return { status: updated.status, shareId: updated.id };
}

export async function getUserSharesService(userId: string) {
  const shares = await prisma.share.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  // Lazy sweep: expired active shares cleanup
  const now = new Date();
  for (const s of shares) {
    if (s.status === "ACTIVE" && s.expiresAt <= now) {
      prisma.share
        .update({ where: { id: s.id }, data: { status: "EXPIRED" } })
        .catch(() => {});
      deleteObjectFromR2(s.objectKey).catch(() => {});
      s.status = "EXPIRED";
    } else if (s.status === "ACTIVE" && s.maxUses !== null && s.usedCount >= s.maxUses) {
      prisma.share
        .update({
          where: { id: s.id },
          data: { status: "EXHAUSTED", exhaustedAt: s.exhaustedAt ?? new Date() },
        })
        .catch(() => {});
      s.status = "EXHAUSTED";
      if (!s.exhaustedAt) s.exhaustedAt = new Date();
    }
  }

  return shares.map((s) => ({
    id: s.id,
    status: s.status,
    objectSize: Number(s.objectSize),
    fileCount: s.fileCount,
    maxUses: s.maxUses,
    usedCount: s.usedCount,
    expiresAt: s.expiresAt,
    createdAt: s.createdAt,
    activatedAt: s.activatedAt,
    exhaustedAt: s.exhaustedAt,
    revokedAt: s.revokedAt,
  }));
}

export async function revokeShareService(userId: string, shareId: string) {
  const share = await prisma.share.findFirst({
    where: { id: shareId, userId },
  });
  if (!share) {
    throw new AppError(404, ErrorCodes.SHARE_NOT_FOUND, "Share not found");
  }

  // If share was still in UPLOADING state with an active multipart upload, abort it in storage
  if (share.uploadId) {
    abortMultipartUpload(share.objectKey, share.uploadId).catch(() => {});
  }

  const updated = await prisma.share.update({
    where: { id: shareId },
    data: { status: "REVOKED", uploadId: null, revokedAt: new Date() },
  });

  deleteObjectFromR2(share.objectKey).catch(() => {});

  return { status: updated.status, shareId: updated.id };
}
