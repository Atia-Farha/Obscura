// src/modules/access/access.service.ts
import { prisma } from "../../lib/prisma";
import { AppError, ErrorCodes } from "../../lib/errors";
import { getPresignedDownloadUrl, deleteObjectFromR2 } from "../../lib/r2";
import jwt from "jsonwebtoken";

export async function getShareMetadataService(shareId: string) {
  const share = await prisma.share.findUnique({ where: { id: shareId } });
  if (
    !share ||
    share.status === "DELETED" ||
    share.status === "CLEANUP_PENDING"
  ) {
    throw new AppError(
      404,
      ErrorCodes.SHARE_NOT_FOUND,
      "This link is no longer available.",
    );
  }
  if (share.status === "REVOKED") {
    throw new AppError(
      410,
      ErrorCodes.SHARE_REVOKED,
      "The sender revoked this link.",
    );
  }
  if (share.expiresAt <= new Date() || share.status === "EXPIRED") {
    if (share.status === "ACTIVE") {
      prisma.share.update({ where: { id: share.id }, data: { status: "EXPIRED" } }).catch(() => {});
      deleteObjectFromR2(share.objectKey).catch(() => {});
    }
    throw new AppError(
      410,
      ErrorCodes.SHARE_EXPIRED,
      `This link expired on ${share.expiresAt.toISOString()}.`,
    );
  }
  if (share.maxUses !== null && share.usedCount >= share.maxUses) {
    throw new AppError(
      410,
      ErrorCodes.SHARE_USAGE_EXHAUSTED,
      "This link has reached its download limit.",
    );
  }
  return {
    status: "ACTIVE",
    fileCount: share.fileCount,
    objectSize: Number(share.objectSize),
    expiresAt: share.expiresAt,
    remainingUses:
      share.maxUses !== null ? share.maxUses - share.usedCount : null,
    maxUses: share.maxUses,
  };
}

export async function consumeShareAccessService(shareId: string) {
  const result: any[] = await prisma.$queryRaw`
    UPDATE "Share"
    SET "usedCount" = "usedCount" + 1,
        "status"     = CASE
                         WHEN "maxUses" IS NOT NULL AND "usedCount" + 1 >= "maxUses"
                           THEN 'EXHAUSTED'::"ShareStatus"
                         ELSE "status"
                       END,
        "exhaustedAt" = CASE
                          WHEN "maxUses" IS NOT NULL AND "usedCount" + 1 >= "maxUses" AND "exhaustedAt" IS NULL
                            THEN NOW()
                          ELSE "exhaustedAt"
                        END
    WHERE "id" = ${shareId}
      AND "status" = 'ACTIVE'
      AND "expiresAt" > NOW()
      AND ("maxUses" IS NULL OR "usedCount" < "maxUses")
    RETURNING "id", "usedCount", "maxUses", "objectKey", "expiresAt", "fileCount", "objectSize", "status";
  `;
  if (result.length === 0) {
    const share = await prisma.share.findUnique({ where: { id: shareId } });
    if (
      !share ||
      share.status === "DELETED" ||
      share.status === "CLEANUP_PENDING"
    ) {
      throw new AppError(
        404,
        ErrorCodes.SHARE_NOT_FOUND,
        "This link is no longer available.",
      );
    }
    if (share.status === "REVOKED") {
      throw new AppError(
        410,
        ErrorCodes.SHARE_REVOKED,
        "The sender revoked this link.",
      );
    }
    if (share.expiresAt <= new Date() || share.status === "EXPIRED") {
      if (share.status === "ACTIVE") {
        prisma.share.update({ where: { id: share.id }, data: { status: "EXPIRED" } }).catch(() => {});
        deleteObjectFromR2(share.objectKey).catch(() => {});
      }
      throw new AppError(
        410,
        ErrorCodes.SHARE_EXPIRED,
        `This link expired on ${share.expiresAt.toISOString()}.`,
      );
    }
    if (share.maxUses !== null && share.usedCount >= share.maxUses) {
      throw new AppError(
        410,
        ErrorCodes.SHARE_USAGE_EXHAUSTED,
        "This link has reached its download limit.",
      );
    }
    throw new AppError(
      404,
      ErrorCodes.SHARE_NOT_FOUND,
      "This link is no longer available.",
    );
  }
  const share = result[0];
  await prisma.shareAccess.create({
    data: {
      shareId,
      outcome: "AUTHORIZED",
    },
  });
  const downloadUrl = await getPresignedDownloadUrl(share.objectKey);
  const grantToken = jwt.sign(
    { shareId, accessId: share.id },
    process.env.JWT_SECRET || "super_secret_jwt_key_32_chars",
    { expiresIn: "30m" },
  );
  if (share.maxUses !== null && share.usedCount >= share.maxUses) {
    // Status and exhaustedAt were already set atomically in the UPDATE above.
    // Schedule object deletion after 15 minutes to allow current download to finish.
    setTimeout(() => {
      deleteObjectFromR2(share.objectKey).catch(() => {});
    }, 15 * 60 * 1000);
  }
  return {
    status: "ACTIVE",
    fileCount: share.fileCount,
    objectSize: Number(share.objectSize),
    expiresAt: share.expiresAt,
    remainingUses:
      share.maxUses !== null ? share.maxUses - share.usedCount : null,
    downloadUrl,
    grantToken,
  };
}

export async function resumeDownloadService(
  shareId: string,
  grantToken: string,
) {
  try {
    const decoded = jwt.verify(
      grantToken,
      process.env.JWT_SECRET || "super_secret_jwt_key_32_chars",
    ) as any;

    if (decoded.shareId !== shareId) {
      throw new AppError(
        400,
        ErrorCodes.INVALID_GRANT_TOKEN,
        "Invalid grant token for this share",
      );
    }

    const share = await prisma.share.findUnique({ where: { id: shareId } });
    if (!share) {
      throw new AppError(
        404,
        ErrorCodes.SHARE_NOT_FOUND,
        "Share object not found",
      );
    }

    const downloadUrl = await getPresignedDownloadUrl(share.objectKey);

    return { downloadUrl };
  } catch (err) {
    throw new AppError(
      400,
      ErrorCodes.INVALID_GRANT_TOKEN,
      "Expired or invalid grant token",
    );
  }
}
