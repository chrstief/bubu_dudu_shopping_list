import { errors, Redis } from "@upstash/redis";

const vercelEnvironment = process.env.VERCEL_ENV;
const isVercelPreview = vercelEnvironment === "preview";
const hasUnknownDeployment = process.env.NODE_ENV === "production" &&
  vercelEnvironment !== "production" && !isVercelPreview;

export const showPreviewListErrors = isVercelPreview || hasUnknownDeployment;

class PreviewConfigurationError extends Error {}

export function getPreviewListError(error: unknown) {
  const prefix = "Preview shopping list unavailable.";
  if (error instanceof PreviewConfigurationError) return `${prefix} ${error.message}`;
  if (error instanceof errors.UrlError) {
    return `${prefix} Set the Preview Redis URL to the database's REST URL.`;
  }
  if (error instanceof errors.UpstashError) {
    const reason = error.message.split(", command was:", 1)[0];
    if (/\b(NOPERM|permission)\b/i.test(reason)) {
      return `${prefix} Check that the preview token has access to shoppingList:preview.`;
    }
    if (/\b(unauthorized|wrongpass|invalid token|invalid password)\b/i.test(reason)) {
      return `${prefix} Upstash rejected the preview token. Check that it belongs to the configured database.`;
    }
  }
  return `${prefix} Check the Preview Redis REST URL and restricted token.`;
}

let shoppingList: { redis: Redis; key: string } | undefined;

export function getShoppingList() {
  if (shoppingList) return shoppingList;
  if (hasUnknownDeployment) {
    throw new PreviewConfigurationError("Enable Vercel system environment variables so Preview receives VERCEL_ENV.");
  }

  if (isVercelPreview) {
    const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL)?.trim();
    const token = process.env.PREVIEW_UPSTASH_REDIS_REST_TOKEN?.trim();
    if (!url) throw new PreviewConfigurationError("Set KV_REST_API_URL in the Preview environment.");
    if (!token) throw new PreviewConfigurationError("Set PREVIEW_UPSTASH_REDIS_REST_TOKEN in the Preview environment.");

    shoppingList = { redis: new Redis({ url, token }), key: "shoppingList:preview" };
  } else {
    shoppingList = { redis: Redis.fromEnv(), key: "shoppingList" };
  }

  return shoppingList;
}
