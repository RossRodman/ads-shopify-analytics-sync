import pg from "pg";
import { config } from "./config.js";

export const pool = new pg.Pool({ connectionString: config.DATABASE_URL });

export function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[],
) {
  return pool.query<T>(text, params);
}

export function upserter<T extends object>(table: string, keys: string[], fields: string[]) {
  const columns = [...keys, ...fields].join(", ");
  const updates = fields.map((c) => `${c} = excluded.${c}`).join(", ");
  const sql = `
    insert into ${table} (${columns}, synced_at)
    select ${columns}, now() from jsonb_populate_recordset(null::${table}, $1::jsonb)
    on conflict (${keys.join(", ")}) do update set ${updates}, synced_at = now()
  `;

  return async (rows: T[]) => {
    if (rows.length === 0) return 0;
    const { rowCount } = await query(sql, [JSON.stringify(rows)]);
    return rowCount ?? 0;
  };
}

export async function closeDb() {
  await pool.end();
}
