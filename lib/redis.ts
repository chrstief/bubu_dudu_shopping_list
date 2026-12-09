import { Redis } from "@upstash/redis";

const vercelEnvironment = process.env.VERCEL_ENV;
const isVercelPreview = vercelEnvironment === "preview";
const hasUnknownDeployment = process.env.NODE_ENV === "production" &&
  vercelEnvironment !== "production" && !isVercelPreview;

export const showPreviewListErrors = isVercelPreview || hasUnknownDeployment;
export const previewListError = "Preview shopping list unavailable. Check the Vercel environment and preview Redis configuration.";

let shoppingList: { redis: Redis; key: string } | undefined;

export function getShoppingList() {
  if (shoppingList) return shoppingList;
  if (hasUnknownDeployment) throw new Error(previewListError);

  if (isVercelPreview) {
    const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL)?.trim();
    const token = process.env.PREVIEW_UPSTASH_REDIS_REST_TOKEN?.trim();
    if (!url || !token) throw new Error(previewListError);

    shoppingList = { redis: new Redis({ url, token }), key: "shoppingList:preview" };
  } else {
    shoppingList = { redis: Redis.fromEnv(), key: "shoppingList" };
  }

  return shoppingList;
}
