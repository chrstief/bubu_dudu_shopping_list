import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { isValidNormalizedItem, normalizeItemInput } from "../lib/itemValidation";

function findItem(ctx: QueryCtx, name: string) {
  return ctx.db.query("items").withIndex("by_name", (q) => q.eq("name", name)).unique();
}

export const list = query({
  args: {},
  handler: async (ctx) => (await ctx.db.query("items").collect()).map((item) => item.name),
});

export const add = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const name = normalizeItemInput(args.name);
    if (!isValidNormalizedItem(name)) throw new Error("Invalid item");
    if (!(await findItem(ctx, name))) await ctx.db.insert("items", { name });
  },
});

export const remove = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const item = await findItem(ctx, normalizeItemInput(args.name));
    if (item) await ctx.db.delete("items", item._id);
  },
});
