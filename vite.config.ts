import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "preload-shopping-list-ui",
      apply: "build",
      transformIndexHtml(_html, { bundle, chunk }) {
        // Fetch the UI alongside the entry module that connects to Convex.
        return (chunk?.dynamicImports ?? [])
          .filter((file) => bundle?.[file]?.type === "chunk")
          .map((file) => ({
            tag: "link",
            attrs: { rel: "modulepreload", crossorigin: "", href: `/${file}` },
          }));
      },
    },
  ],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
});
