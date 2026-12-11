import { config } from "./config.js";
import { closeDb, query } from "./db.js";

async function main() {
  const { rows } = await query<{ now: Date }>("select now()");
  console.log(`[${config.NODE_ENV}] database connected at ${rows[0]?.now.toISOString()}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(closeDb);
