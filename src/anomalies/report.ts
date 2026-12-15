import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import { getSummary } from "../dashboard/queries.js";
import { type Anomaly, findAnomalies, METRICS } from "./detect.js";

const SYSTEM = `You are a performance marketing analyst for a Shopify store.
You receive account totals and anomalies found in daily Meta and Google Ads campaign data.
Write a short report in Markdown for the store owner:
- a one-paragraph overview of the period;
- one section per anomaly, most urgent first: what happened, the likely cause, what to check or change;
- a final list of the three most important next steps.
Use only the numbers provided. Do not invent data.`;

const round = (n: number) => Math.round(n * 1000) / 1000;

function formatAnomaly(a: Anomaly) {
  const range = a.dates.length > 1 ? `${a.dates[0]}..${a.dates.at(-1)}` : a.dates[0];
  const metrics = METRICS.map(
    (key) => `${key} ${round(a.actual[key])} (usual ${round(a.baseline[key])})`,
  ).join(", ");
  return `- ${range} ${a.platform} "${a.name}": ${a.kind} - ${metrics}`;
}

async function writeReport(days: number, anomalies: string) {
  const summary = await getSummary(days);
  const client = new Anthropic({ apiKey: config.ANTHROPIC_API_KEY });

  const response = await client.beta.messages.create({
    model: config.ANTHROPIC_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium" },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Period: last ${days} days.\n\nTotals:\n${JSON.stringify(summary, null, 2)}\n\nAnomalies:\n${anomalies}`,
      },
    ],
  });

  if (response.stop_reason === "refusal") throw new Error("The model declined to write the report");

  return response.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("\n")
    .trim();
}

export async function createReport(days: number) {
  const anomalies = await findAnomalies(days);
  if (!anomalies.length) return `No anomalies found in the last ${days} days.`;

  const list = anomalies.map(formatAnomaly).join("\n");
  const section = `## Anomalies\n\n${list}`;
  if (!config.ANTHROPIC_API_KEY) return section;

  return `${await writeReport(days, list)}\n\n${section}`;
}
