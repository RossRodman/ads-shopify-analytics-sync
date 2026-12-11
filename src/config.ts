import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  SYNC_LOOKBACK_DAYS: z.coerce.number().int().positive().default(28),
});

export const config = schema.parse(process.env);
