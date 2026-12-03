import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export const config = {
  // Server & Environment
  node_env: process.env.NODE_ENV || "development",
  port: process.env.PORT || 4000,
  database_url: process.env.DATABASE_URL!,
  app_url: process.env.APP_URL || "http://localhost:3000",

  bcrypt_salt_rounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,

  // Stripe Billing & Subscription
  stripe_secret_key: process.env.STRIPE_SECRET_KEY!,
  stripe_product_key: process.env.STRIPE_PRO_PRICE_ID!,
  stripe_webhook_secret: process.env.STRIPE_WEBHOOK_SECRET!,

  // S3-Compatible Object Storage
  r2_account_id: process.env.R2_ACCOUNT_ID!,
  r2_access_key_id: process.env.R2_ACCESS_KEY_ID!,
  r2_secret_access_key: process.env.R2_SECRET_ACCESS_KEY!,
  r2_bucket: process.env.R2_BUCKET!,

    resend_api_key: process.env.RESEND_API_KEY || "",
};