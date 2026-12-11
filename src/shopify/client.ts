import { setTimeout as sleep } from "node:timers/promises";
import { config } from "../config.js";
import { getAccessToken, shopUrl } from "./auth.js";

type GraphqlResponse<T> = {
  data?: T;
  errors?: { message: string; extensions?: { code?: string } }[];
};

const MAX_RETRIES = 5;

export async function shopifyGraphql<T>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${shopUrl()}/admin/api/${config.SHOPIFY_API_VERSION}/graphql.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": await getAccessToken(),
      },
      body: JSON.stringify({ query, variables }),
    });

    const body = res.ok ? ((await res.json()) as GraphqlResponse<T>) : undefined;
    const throttled =
      res.status === 429 || body?.errors?.some((e) => e.extensions?.code === "THROTTLED");

    if (throttled && attempt < MAX_RETRIES) {
      await sleep(1000 * 2 ** attempt);
      continue;
    }
    if (!body) throw new Error(`Shopify request failed: ${res.status} ${await res.text()}`);
    if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).join("; "));
    if (!body.data) throw new Error("Shopify response has no data");
    return body.data;
  }
}
