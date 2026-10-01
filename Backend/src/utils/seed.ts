import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";
import { config } from "../config";

// ১. Seed Admin Account
export const seedAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL || "admin@obscura.com";

    const isExist = await prisma.user.findUnique({
      where: { email },
    });

    if (isExist) {
      console.log(" Admin Account Already Exists!");
      return;
    }

    const password = process.env.ADMIN_PASSWORD || "admin123456";
    const hashedPassword = await bcrypt.hash(
      password,
      Number(config.bcrypt_salt_rounds || 12)
    );

    const admin = await prisma.user.create({
      data: {
        name: "Super Admin",
        email,
        password: hashedPassword,
        role: "ADMIN",
        emailVerified: true,
        subscription: {
          create: {
            plan: "PRO",
            status: "active",
          },
        },
      },
    });

    console.log("Super Admin Created Successfully:", admin.email);
  } catch (error) {
    console.error(" Error Seeding Admin:", error);
  }
};

// ২. Seed Tester Pro User (Pro Subscription Account)
export const seedProUser = async () => {
  try {
    const email = "pro@obscura.com";

    const isExist = await prisma.user.findUnique({
      where: { email },
    });

    if (isExist) {
      console.log("Pro Tester User Already Exists!");
      return;
    }

    const hashedPassword = await bcrypt.hash(
      "user123456",
      Number(config.bcrypt_salt_rounds || 12)
    );

    const proUser = await prisma.user.create({
      data: {
        name: "Obscura Pro Tester",
        email,
        password: hashedPassword,
        role: "USER",
        emailVerified: true,
        subscription: {
          create: {
            plan: "PRO",
            status: "active",
          },
        },
      },
    });

    console.log("Pro Tester User Created:", proUser.email);
  } catch (error) {
    console.error("Error Seeding Pro User:", error);
  }
};

// ৩. Seed Tester Free User (Free Subscription Account)
export const seedFreeUser = async () => {
  try {
    const email = "user@obscura.com";

    const isExist = await prisma.user.findUnique({
      where: { email },
    });

    if (isExist) {
      console.log(" Free Tester User Already Exists!");
      return;
    }

    const hashedPassword = await bcrypt.hash(
      "user123456",
      Number(config.bcrypt_salt_rounds || 12)
    );

    const freeUser = await prisma.user.create({
      data: {
        name: "Obscura Free Tester",
        email,
        password: hashedPassword,
        role: "USER",
        emailVerified: true,
        subscription: {
          create: {
            plan: "FREE",
            status: "active",
          },
        },
      },
    });

    console.log(" Free Tester User Created:", freeUser.email);
  } catch (error) {
    console.error(" Error Seeding Free User:", error);
  }
};

export const seedAll = async () => {
  console.log("Starting Database Seeding...");
  await seedAdmin();
  await seedProUser();
  await seedFreeUser();
  console.log("Seeding Completed Successfully!");
};