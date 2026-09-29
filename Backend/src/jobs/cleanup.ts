import { prisma } from "../lib/prisma";
import { deleteObjectFromR2 } from "../lib/r2";
import { boss } from "./boss";

export const registerCleanupJobs = async () => {
  await boss.createQueue("expire-shares-job");

  await boss.schedule("expire-shares-job", "*/10 * * * *");

  await boss.work("expire-shares-job", async () => {
    console.log("🔍 Checking for expired shares...");

    const expiredShares = await prisma.share.findMany({
      where: {
        expiresAt: { lte: new Date() },
        status: "ACTIVE",
      },
    });

    if (expiredShares.length === 0) {
      return;
    }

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

    console.log(`Total ${expiredShares.length} expired shares cleaned up successfully.`);
  });
};