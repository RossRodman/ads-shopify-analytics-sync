import { query } from "./db.js";

export type SyncSource = "shopify" | "meta" | "google" | "demo";

export async function startSyncRun(source: SyncSource, from: Date, to: Date) {
  const { rows } = await query<{ id: string }>(
    "insert into sync_runs (source, range_from, range_to) values ($1, $2, $3) returning id",
    [source, from, to],
  );
  return rows[0]!.id;
}

export async function finishSyncRun(id: string, rowsUpserted: number) {
  await query(
    "update sync_runs set status = 'success', rows_upserted = $2, finished_at = now() where id = $1",
    [id, rowsUpserted],
  );
}

export async function failSyncRun(id: string, err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  await query(
    "update sync_runs set status = 'failed', error = $2, finished_at = now() where id = $1",
    [id, message],
  );
}
