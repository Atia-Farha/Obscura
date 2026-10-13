import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "../lib/prisma";
import { config } from "../config";
import { Resend } from "resend";
import { verificationEmailTemplate } from "../templates/verificationEmail";
import { resetPasswordEmailTemplate } from "../templates/resetPasswordEmail";

const resend = new Resend(config.resend_api_key || process.env.RESEND_API_KEY);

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

  user: {
    changeEmail: {
      enabled: true,
      async sendVerificationEmail({
        user,
        newEmail,
        url,
      }: {
        user: any;
        newEmail: string;
        url: string;
      }) {
        const frontendOrigin = config.app_url || "http://localhost:3000";
        const parsedUrl = new URL(url);
        const verificationLink = `${frontendOrigin}/verify-email${parsedUrl.search}`;

        console.log(
          `✉️ Email change verification link for ${newEmail}: ${verificationLink}`,
        );
        try {
          const { error } = await resend.emails.send({
            from: "Obscura Security <onboarding@resend.dev>",
            to: newEmail,
            subject: "Verify your new Obscura Email Address",
            html: verificationEmailTemplate(user.name, verificationLink),
          });
          if (error) console.error(" Resend changeEmail error:", error);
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
    }: {
      user: any;
      url: string;
      token: string;
    }) {
      const frontendOrigin = config.app_url || "http://localhost:3000";
      const parsedUrl = new URL(url);
      const resetLink = `${frontendOrigin}/reset-password${parsedUrl.search}`;

      console.log(` Reset password link for ${user.email}: ${resetLink}`);
      try {
        const { error } = await resend.emails.send({
          from: "Obscura Security <onboarding@resend.dev>",
          to: user.email,
          subject: "Reset your Obscura Password",
          html: resetPasswordEmailTemplate(user.name, resetLink),
        });
        if (error) {
          console.error(" Resend reset password error:", error);
        }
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
      const verificationLink = `${frontendOrigin}/verify-email${parsedUrl.search}`;

      console.log(` Verification link for ${user.email}: ${verificationLink}`);
      try {
        const { data, error } = await resend.emails.send({
          from: "Obscura Security <onboarding@resend.dev>",
          to: user.email,
          subject: "Verify your Obscura Email Address",
          html: verificationEmailTemplate(user.name, verificationLink),
        });

        if (error) {
          console.error(" Resend verification error:", error);
        } else {
          console.log(" Verification email sent successfully! ID:", data?.id);
        }
      } catch (err) {
        console.error("Failed to send verification email:", err);
      }
    },
  },
});
