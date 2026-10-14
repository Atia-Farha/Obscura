import { betterAuth } from "better-auth";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { bearer } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "../lib/prisma";
import { config } from "../config";
import nodemailer from "nodemailer";
import { verificationEmailTemplate } from "../templates/verificationEmail";
import { resetPasswordEmailTemplate } from "../templates/resetPasswordEmail";

// Nodemailer Gmail SMTP Transporter
export const transporter = nodemailer.createTransport({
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

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const existing = await prisma.user.findUnique({
            where: { email: user.email.toLowerCase() },
          });
          if (existing) {
            throw new Error("An account with this email already exists.");
          }
        },
      },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/change-email") {
        const body = ctx.body as any;
        const newEmail = body?.newEmail?.trim()?.toLowerCase();
        if (newEmail) {
          const existing = await prisma.user.findUnique({
            where: { email: newEmail },
          });
          if (existing) {
            throw new APIError("BAD_REQUEST", {
              message: "An account with this email address already exists.",
            });
          }
        }
      }
    }),
  },

  user: {
    changeEmail: {
      enabled: true,
      async sendChangeEmailConfirmation({
        user,
        newEmail,
        url,
        token,
      }: {
        user: any;
        newEmail: string;
        url: string;
        token: string;
      }) {
        const frontendOrigin = config.app_url || "http://localhost:3000";
        const parsedUrl = new URL(url);
        const tokenVal = token || parsedUrl.searchParams.get("token") || "";
        const loginCallback = `${frontendOrigin}/dashboard?emailChanged=true`;
        const verificationLink = `${frontendOrigin}/api/auth/verify-email?token=${tokenVal}&callbackURL=${encodeURIComponent(loginCallback)}`;

        console.log(
          `✉️ Email change verification link for ${newEmail}: ${verificationLink}`,
        );
        try {
          await transporter.sendMail({
            from: `"Obscura Security" <${process.env.SMTP_USER}>`,
            to: newEmail,
            subject: "Verify your new Obscura Email Address",
            html: verificationEmailTemplate(user.name, verificationLink),
          });
          console.log(`✉️ Change email verification sent to ${newEmail}`);
        } catch (err) {
          console.error("Failed to send change email verification:", err);
        }
      },
    },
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
      token,
    }: {
      user: any;
      url: string;
      token: string;
    }) {
      const frontendOrigin = config.app_url || "http://localhost:3000";
      const parsedUrl = new URL(url);
      // Better Auth gives us the token directly as the `token` arg, and also
      // embeds it in `url` at the path: <baseURL>/reset-password/<token>?callbackURL=...
      // Prefer the explicit token; fall back to the path for safety.
      const tokenFromPath =
        parsedUrl.pathname.match(/\/reset-password\/(.+)$/)?.[1] ?? "";
      const resetToken = token || tokenFromPath;
      const callbackSearch = parsedUrl.search || "";
      const resetLink = `${frontendOrigin}/reset-password/${resetToken}${callbackSearch}`;

      console.log(
        `🔑 [sendResetPassword v2 - token-fix] raw url from Better Auth: ${url}\n` +
          `   token arg: ${token}\n` +
          `   final link emailed: ${resetLink}`,
      );

      console.log(`🔑 Reset password link for ${user.email}: ${resetLink}`);
      try {
        await transporter.sendMail({
          from: `"Obscura Security" <${process.env.SMTP_USER}>`,
          to: user.email,
          subject: "Reset your Obscura Password",
          html: resetPasswordEmailTemplate(user.name, resetLink),
        });
        console.log(`🔑 Reset password email sent to ${user.email}`);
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
      const frontendOrigin = config.app_url || "http://localhost:3000";
      const parsedUrl = new URL(url);
      const token = parsedUrl.searchParams.get("token") || "";
      const loginCallback = `${frontendOrigin}/login?verified=true&email=${encodeURIComponent(user.email)}`;
      const verificationLink = `${frontendOrigin}/api/auth/verify-email?token=${token}&callbackURL=${encodeURIComponent(loginCallback)}`;

      console.log(`✉️ Verification link for ${user.email}: ${verificationLink}`);
      try {
        await transporter.sendMail({
          from: `"Obscura Security" <${process.env.SMTP_USER}>`,
          to: user.email,
          subject: "Verify your Obscura Email Address",
          html: verificationEmailTemplate(user.name, verificationLink),
        });
        console.log(`✉️ Verification email sent successfully to ${user.email}`);
      } catch (err) {
        console.error("Failed to send verification email:", err);
      }
    },
  },
});
