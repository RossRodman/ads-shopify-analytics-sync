import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const optional = z
  .string()
  .optional()
  .transform((v) => (v ? v : undefined));

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),

  SHOPIFY_SHOP: optional,
  SHOPIFY_CLIENT_ID: optional,
  SHOPIFY_CLIENT_SECRET: optional,
  SHOPIFY_API_VERSION: z.string().default("2026-10"),

  META_ACCESS_TOKEN: optional,
  META_AD_ACCOUNT_ID: optional,
  META_API_VERSION: z.string().default("v25.0"),

  GOOGLE_ADS_CLIENT_ID: optional,
  GOOGLE_ADS_CLIENT_SECRET: optional,
  GOOGLE_ADS_REFRESH_TOKEN: optional,
  GOOGLE_ADS_DEVELOPER_TOKEN: optional,
  GOOGLE_ADS_LOGIN_CUSTOMER_ID: optional,
  GOOGLE_ADS_CUSTOMER_ID: optional,

  ANTHROPIC_API_KEY: optional,

  SYNC_LOOKBACK_DAYS: z.coerce.number().int().positive().default(28),
});

export type Config = z.infer<typeof schema>;

export const config: Config = schema.parse(process.env);
