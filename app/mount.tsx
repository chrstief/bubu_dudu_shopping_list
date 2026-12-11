import { createRoot } from "react-dom/client";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { EmojiParticlesProvider } from "@/components/emoji-particles/emoji-particles";
import { Items } from "./items";

export function mount(client: ConvexReactClient, releaseStartupWatch: () => void) {
  createRoot(document.getElementById("root")!).render(
    <ConvexProvider client={client}>
      <main className="flex flex-col gap-5 items-center max-w-sm mx-auto my-14 px-4">
        <EmojiParticlesProvider>
          <Items releaseStartupWatch={releaseStartupWatch} />
        </EmojiParticlesProvider>
      </main>
    </ConvexProvider>,
  );
}
