import { ConvexReactClient } from "convex/react";
import { api } from "@/convex/_generated/api";
import "./globals.css";

const url = import.meta.env.VITE_CONVEX_URL;
if (url) {
  const client = new ConvexReactClient(url);
  // Keep the first subscription alive even if the UI takes a while to download.
  let unsubscribe: (() => void) | undefined = client.watchQuery(api.items.list, {}).onUpdate(() => {});
  function releaseStartupWatch() {
    unsubscribe?.();
    unsubscribe = undefined;
  }
  void import("./mount").then(({ mount }) => mount(client, releaseStartupWatch));
}
