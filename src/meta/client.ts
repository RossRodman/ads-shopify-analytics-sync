import { setTimeout as sleep } from "node:timers/promises";
import { config } from "../config.js";

type MetaError = { error?: { message: string; code?: number } };
type MetaPage<T> = { data: T[]; paging?: { next?: string } } & MetaError;

const RATE_LIMIT_CODES = new Set([4, 17, 32, 613, 80000, 80004]);
const MAX_RETRIES = 5;

function token() {
  if (!config.META_ACCESS_TOKEN) throw new Error("META_ACCESS_TOKEN is not set");
  return config.META_ACCESS_TOKEN;
}

export function accountId() {
  if (!config.META_AD_ACCOUNT_ID) throw new Error("META_AD_ACCOUNT_ID is not set");
  return config.META_AD_ACCOUNT_ID.replace(/^act_/, "");
}

async function getPage<T>(url: string): Promise<MetaPage<T>> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
    const body = (await res.json()) as MetaPage<T>;

    if (body.error) {
      if (RATE_LIMIT_CODES.has(body.error.code ?? 0) && attempt < MAX_RETRIES) {
        await sleep(2000 * 2 ** attempt);
        continue;
      }
      throw new Error(`Meta API error ${body.error.code}: ${body.error.message}`);
    }
    if (!res.ok) throw new Error(`Meta request failed: ${res.status}`);
    return body;
  }
}

export async function metaAll<T>(path: string, params: Record<string, string>) {
  const url = new URL(`https://graph.facebook.com/${config.META_API_VERSION}/${path}`);
  url.search = new URLSearchParams(params).toString();
  const items: T[] = [];
  let next: string | undefined = url.toString();

  while (next) {
    const page: MetaPage<T> = await getPage<T>(next);
    items.push(...page.data);
    next = page.paging?.next;
  }
  return items;
}
