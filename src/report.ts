import { mkdir, writeFile } from "node:fs/promises";
import { createReport } from "./anomalies/report.js";
import { config } from "./config.js";
import { closeDb } from "./db.js";
import { day } from "./sync-runs.js";

async function main() {
  const days = Number(process.argv[2]) || config.SYNC_LOOKBACK_DAYS;
  const report = await createReport(days);

  await mkdir("reports", { recursive: true });
  const file = `reports/${day(new Date())}.md`;
  await writeFile(file, `# Ads report, last ${days} days\n\n${report}\n`);

  console.log(report);
  console.log(`\nSaved to ${file}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(closeDb);
