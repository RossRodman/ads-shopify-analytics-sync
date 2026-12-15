import { vi } from "vitest";
import { query } from "../src/db.js";

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export function mockFetch(handler: (url: URL, body: string) => Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) =>
      handler(new URL(String(input)), String(init?.body ?? "")),
    ),
  );
}

export async function rows<T = Record<string, unknown>>(sql: string) {
  return (await query(sql)).rows as T[];
}

export async function keyCounts(table: string, keys: string) {
  const [row] = await rows<{ total: number; unique: number }>(
    `select count(*)::int total, count(distinct (${keys}))::int unique from ${table}`,
  );
  return row;
}

export function syncRuns() {
  return rows<{ source: string; status: string; rows_upserted: number; error: string | null }>(
    "select source, status, rows_upserted, error from sync_runs order by id",
  );
}
