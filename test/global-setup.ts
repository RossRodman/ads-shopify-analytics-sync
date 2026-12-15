import pg from "pg";

export default async function () {
  const url = new URL(process.env.DATABASE_URL!);
  const name = url.pathname.slice(1);
  url.pathname = "/postgres";

  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  const { rowCount } = await admin.query("select 1 from pg_database where datname = $1", [name]);
  if (!rowCount) await admin.query(`create database "${name}"`);
  await admin.end();

  const { migrate } = await import("../src/migrate.js");
  const { closeDb } = await import("../src/db.js");
  await migrate();
  await closeDb();
}
