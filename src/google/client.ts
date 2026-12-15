import { setTimeout as sleep } from "node:timers/promises";
import { config } from "../config.js";
import { getAccessToken } from "./auth.js";

type SearchResponse<T> = { results?: T[]; nextPageToken?: string };

const MAX_RETRIES = 5;
const digits = (id: string) => id.replace(/\D/g, "");

export function customerId() {
  if (!config.GOOGLE_ADS_CUSTOMER_ID) throw new Error("GOOGLE_ADS_CUSTOMER_ID is not set");
  return digits(config.GOOGLE_ADS_CUSTOMER_ID);
}

async function headers() {
  if (!config.GOOGLE_ADS_DEVELOPER_TOKEN) throw new Error("GOOGLE_ADS_DEVELOPER_TOKEN is not set");

  const result: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${await getAccessToken()}`,
    "developer-token": config.GOOGLE_ADS_DEVELOPER_TOKEN,
  };
  if (config.GOOGLE_ADS_LOGIN_CUSTOMER_ID) {
    result["login-customer-id"] = digits(config.GOOGLE_ADS_LOGIN_CUSTOMER_ID);
  }
  return result;
}

async function searchPage<T>(query: string, pageToken?: string): Promise<SearchResponse<T>> {
  const url = `https://googleads.googleapis.com/${config.GOOGLE_ADS_API_VERSION}/customers/${customerId()}/googleAds:search`;

  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify({ query, pageToken }),
    });

    if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
      await sleep(2000 * 2 ** attempt);
      continue;
    }
    if (!res.ok) throw new Error(`Google Ads request failed: ${res.status} ${await res.text()}`);
    return (await res.json()) as SearchResponse<T>;
  }
}

export async function gaql<T>(query: string) {
  const rows: T[] = [];
  let pageToken: string | undefined;

  do {
    const page = await searchPage<T>(query, pageToken);
    rows.push(...(page.results ?? []));
    pageToken = page.nextPageToken;
  } while (pageToken);

  return rows;
}
