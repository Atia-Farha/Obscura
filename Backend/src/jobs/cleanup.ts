import { prisma } from "../lib/prisma";
import { abortMultipartUpload, deleteObjectFromR2 } from "../lib/r2";
import { boss } from "./boss";

export const registerCleanupJobs = async () => {
  await boss.schedule("expire-shares-job", "*/10 * * * *");

  await boss.work("expire-shares-job", async () => {
    console.log("🔍 Checking for expired & stale shares...");

    // 1. Expired ACTIVE shares
    const expiredShares = await prisma.share.findMany({
      where: {
        expiresAt: { lte: new Date() },
        status: "ACTIVE",
      },
    });

    for (const share of expiredShares) {
      try {
        await deleteObjectFromR2(share.objectKey);
        await prisma.share.update({
          where: { id: share.id },
          data: { status: "EXPIRED" },
        });
        console.log(`Expired share cleaned up: ${share.id}`);
      } catch (err) {
        console.error(`Failed to cleanup share ${share.id}:`, err);
      }
    }

    // 2. Abandoned UPLOADING shares (older than 2 hours)
    const staleUploads = await prisma.share.findMany({
      where: {
        status: "UPLOADING",
        createdAt: { lte: new Date(Date.now() - 2 * 60 * 60 * 1000) },
      },
    });

    for (const share of staleUploads) {
      try {
        if (share.uploadId) {
          await abortMultipartUpload(share.objectKey, share.uploadId).catch(() => {});
        }
        await deleteObjectFromR2(share.objectKey).catch(() => {});
        await prisma.share.update({
          where: { id: share.id },
          data: { status: "FAILED", uploadId: null },
        });
        console.log(`Stale uploading share cleaned up: ${share.id}`);
      } catch (err) {
        console.error(`Failed to cleanup stale upload ${share.id}:`, err);
      }
    }

    console.log(`Total ${expiredShares.length} expired shares cleaned up successfully.`);
  });
};
