import { config } from "../config.js";

let cached: { token: string; expiresAt: number } | undefined;

export function shopUrl() {
  const shop = config.SHOPIFY_SHOP;
  if (!shop) throw new Error("SHOPIFY_SHOP is not set");
  return shop.startsWith("http") ? shop : `https://${shop}`;
}

export function shopDomain() {
  return new URL(shopUrl()).host;
}

export async function getAccessToken() {
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;

  const { SHOPIFY_CLIENT_ID, SHOPIFY_CLIENT_SECRET } = config;
  if (!SHOPIFY_CLIENT_ID || !SHOPIFY_CLIENT_SECRET) {
    throw new Error("SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET are required");
  }

  const res = await fetch(`${shopUrl()}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: SHOPIFY_CLIENT_ID,
      client_secret: SHOPIFY_CLIENT_SECRET,
    }),
  });

  if (!res.ok) {
    throw new Error(`Shopify token request failed: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in?: number };
  cached = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 86_400) * 1000,
  };
  return cached.token;
}
