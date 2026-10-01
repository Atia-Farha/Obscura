import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "../lib/prisma";
import nodemailer from "nodemailer";

// Nodemailer Transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:4000",
  trustedOrigins: [
    "http://localhost:3000",
    "http://localhost:4000",
    "http://localhost:5173",
  ],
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
    requireEmailVerification: false,
    async sendResetPassword({ user, url }: { user: any; url: string; token: string }) {
      console.log(`🔑 Reset password link for ${user.email}: ${url}`);
      try {
        await transporter.sendMail({
          from: `"Obscura Security" <${process.env.SMTP_USER}>`,
          to: user.email,
          subject: "Reset your Obscura Password",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
              <h2 style="color: #4F46E5;">Obscura Security</h2>
              <p>Hello <strong>${user.name || "User"}</strong>,</p>
              <p>We received a request to reset your Obscura account password.</p>
              <p>Click the button below to set a new password:</p>
              <a href="${url}" style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; margin: 16px 0;">Reset Password</a>
              <p style="font-size: 12px; color: #6b7280;">If you did not request a password reset, please ignore this email.</p>
            </div>
          `,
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
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
              <h2 style="color: #4F46E5;">Welcome to Obscura!</h2>
              <p>Hello <strong>${user.name || "User"}</strong>,</p>
              <p>Thank you for registering with Obscura. Please confirm your email address by clicking the button below:</p>
              <a href="${url}" style="display: inline-block; padding: 12px 24px; background-color: #10B981; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; margin: 16px 0;">Verify Email Address</a>
              <p style="font-size: 12px; color: #6b7280;">If you did not sign up for Obscura, please ignore this email.</p>
            </div>
          `,
        });
      } catch (err) {
        console.error("Failed to send verification email:", err);
      }
    },
  },
});
