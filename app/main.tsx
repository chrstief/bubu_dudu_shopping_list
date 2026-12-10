import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { EmojiParticlesProvider } from "@/components/emoji-particles/emoji-particles";
import { Items } from "./items";
import heroImage from "./assets/aac829889e740dbeece2cf04649f2a46-fotor-bg-remover-20230506134539.png";
import "./globals.css";

const url = import.meta.env.VITE_CONVEX_URL;
const root = createRoot(document.getElementById("root")!);

if (url) {
  root.render(
    <ConvexProvider client={new ConvexReactClient(url)}>
      <main className="flex flex-col gap-5 items-center max-w-sm mx-auto my-14 px-4">
        <img src={heroImage} alt="" width="300" height="300" />
        <EmojiParticlesProvider>
          <Items />
        </EmojiParticlesProvider>
      </main>
    </ConvexProvider>,
  );
} else {
  const message = import.meta.env.VITE_LIST_PREVIEW === "true"
    ? "Preview shopping list unavailable. Set the preview Convex deploy key in Vercel."
    : "Shopping list unavailable. Configure VITE_CONVEX_URL.";
  root.render(<p role="alert" className="mx-auto my-14 max-w-sm px-4">{message}</p>);
}
