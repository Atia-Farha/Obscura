import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "../lib/prisma";
import { config } from "../config";
import nodemailer from "nodemailer";
import { verificationEmailTemplate } from "../templates/verificationEmail";
import { resetPasswordEmailTemplate } from "../templates/resetPasswordEmail";

// Nodemailer Transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const auth = betterAuth({
  plugins: [bearer()],
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:4000",
  trustedOrigins: [
    "http://localhost:3000",
    "http://localhost:4000",
    "http://localhost:5173",
    "https://obscura-share.vercel.app",
    config.app_url,
  ].filter(Boolean),
  advanced: {
    disableCSRFCheck: true,
  },
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "USER",
        required: false,
      },
    },
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      enabled: Boolean(process.env.GOOGLE_CLIENT_ID),
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    async sendResetPassword({
      user,
      url,
    }: {
      user: any;
      url: string;
      token: string;
    }) {
      console.log(`🔑 Reset password link for ${user.email}: ${url}`);
      try {
        await transporter.sendMail({
          from: `"Obscura Security" <${process.env.SMTP_USER}>`,
          to: user.email,
          subject: "Reset your Obscura Password",
          html: resetPasswordEmailTemplate(user.name, url),
        });
      } catch (err) {
        console.error("Failed to send reset password email:", err);
      }
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },

  emailVerification: {
    sendOnSignUp: true,
    async sendVerificationEmail({ user, url }: { user: any; url: string }) {
      console.log(` Verification link for ${user.email}: ${url}`);
      try {
        await transporter.sendMail({
          from: `"Obscura Security" <${process.env.SMTP_USER}>`,
          to: user.email,
          subject: "Verify your Obscura Email Address",
          html: verificationEmailTemplate(user.name, url),
        });
      } catch (err) {
        console.error("Failed to send verification email:", err);
      }
    },
  },
});
