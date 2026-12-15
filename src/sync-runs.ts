import { config } from "./config.js";
import { query } from "./db.js";

export type SyncSource = "shopify" | "meta" | "google" | "demo";
export type SyncRange = { from: Date; to: Date };

export const day = (d: Date) => d.toISOString().slice(0, 10);

export async function runSync(
  source: SyncSource,
  sync: (range: SyncRange) => Promise<number>,
  days = config.SYNC_LOOKBACK_DAYS,
) {
  const to = new Date();
  const from = new Date(to.getTime() - days * 86_400_000);
  const { rows } = await query<{ id: string }>(
    "insert into sync_runs (source, range_from, range_to) values ($1, $2, $3) returning id",
    [source, from, to],
  );
  const id = rows[0]!.id;

  try {
    const total = await sync({ from, to });
    await query(
      "update sync_runs set status = 'success', rows_upserted = $2, finished_at = now() where id = $1",
      [id, total],
    );
    return total;
  } catch (err) {
    await query(
      "update sync_runs set status = 'failed', error = $2, finished_at = now() where id = $1",
      [id, err instanceof Error ? err.message : String(err)],
    );
    throw err;
  }
}
