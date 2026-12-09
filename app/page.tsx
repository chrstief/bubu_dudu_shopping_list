import Image from "next/image";
import { connection } from "next/server";
import heroImage from "./assets/aac829889e740dbeece2cf04649f2a46-fotor-bg-remover-20230506134539.png";
import { getPreviewListError, getShoppingList, showPreviewListErrors } from "@/lib/redis";
import { Items } from "./items";
import { Polling } from "./Polling";
import { EmojiParticlesProvider } from "@/components/emoji-particles/emoji-particles";

export default async function Home() {
  if (showPreviewListErrors) await connection();

  let items: string[];
  try {
    const { redis, key } = getShoppingList();
    items = (await redis.smembers(key))
      .map(String)
      .toSorted((a, b) => a.localeCompare(b));
  } catch (error) {
    if (!showPreviewListErrors) throw error;

    return (
      <p role="alert" className="mx-auto my-14 max-w-sm px-4">
        {getPreviewListError(error)}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5 items-center max-w-sm mx-auto my-14 px-4">
      <Image src={heroImage} alt="" width="300" height="300" />
      <EmojiParticlesProvider>
        <Items items={items} />
      </EmojiParticlesProvider>
      <Polling />
    </div>
  );
}
