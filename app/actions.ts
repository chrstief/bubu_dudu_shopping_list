"use server";
import { getShoppingList, previewListError, showPreviewListErrors } from "@/lib/redis";
import { isValidNormalizedItem, normalizeItemInput } from "@/lib/itemValidation";
import { revalidatePath } from "next/cache";

async function updateItem(item: string, operation: "sadd" | "srem") {
  const normalizedItem = normalizeItemInput(item);
  if (!isValidNormalizedItem(normalizedItem)) return;

  try {
    const { redis, key } = getShoppingList();
    await redis[operation](key, normalizedItem);
  } catch (error) {
    if (!showPreviewListErrors) throw error;
    return { error: previewListError };
  }

  revalidatePath("/");
}

export async function addItem(item: string) {
  return updateItem(item, "sadd");
}

export async function removeItem(item: string) {
  return updateItem(item, "srem");
}

export async function refetchItems() {
  revalidatePath("/");
}
