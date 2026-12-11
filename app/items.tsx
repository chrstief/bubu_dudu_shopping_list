import {
  type ComponentProps,
  type MouseEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import { motion, type Transition } from "motion/react";
import { useMutation, useQueries } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { foodEmojis, getRandomFoodEmoji } from "./foodEmojis";
import { isValidNormalizedItem, normalizeItemInput } from "@/lib/itemValidation";
import { useEmojiParticles } from "@/components/emoji-particles/emoji-particles";
import hero300 from "./assets/shopping-list-hero-300.webp";
import hero500 from "./assets/shopping-list-hero-500.webp";

const itemLayoutTransition = {
  layout: { duration: 0.22, ease: "easeOut" },
} satisfies Transition;

function preventAmbiguousItemClick(event: MouseEvent<HTMLDivElement>) {
  if (event.detail === 0 || !(event.target instanceof Element)) return;

  const clickedItem = event.target.closest("[data-shopping-list-item]");
  if (!clickedItem) return;

  const { currentTarget, clientX, clientY } = event;
  const hitsAnotherItem = document.elementsFromPoint(clientX, clientY).some((element) => {
    const item = element.closest("[data-shopping-list-item]");
    return item?.parentElement === currentTarget && item !== clickedItem;
  });

  // Buttons can cross or move under a tap before it ends during a reflow.
  if (hitsAnotherItem) {
    event.preventDefault();
    event.stopPropagation();
  }
}

function enableNativeSwitch(input: HTMLInputElement | null) {
  if (input && "switch" in input && navigator.maxTouchPoints > 0) {
    input.setAttribute("switch", "");
    input.hidden = false;
  }
}

function ShoppingListButton({
  onNativeTap,
  ...props
}: Pick<ComponentProps<typeof Button>, "children" | "type" | "onClick" | "variant"> & {
  onNativeTap?: () => void;
}) {
  return (
    <div className="group relative">
      <Button
        {...props}
        className="h-15 w-full px-8 text-base group-active:translate-x-boxShadowX group-active:translate-y-boxShadowY group-active:shadow-none"
      />
      {onNativeTap && (
        // A direct tap lets the native switch provide the system haptic.
        // Keep the invisible overlay out of the tab order to avoid a second focus stop.
        <input
          ref={enableNativeSwitch}
          type="checkbox"
          hidden
          tabIndex={-1}
          className="absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-auto opacity-0 [clip-path:inset(0_round_var(--radius-base))]"
          onInput={onNativeTap}
        />
      )}
    </div>
  );
}

function AddItemForm({ onAdd }: { onAdd: (item: string) => void }) {
  const [inputValue, setInputValue] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [placeholderEmoji, setPlaceholderEmoji] = useState(foodEmojis[0]);
  const { confetti } = useEmojiParticles();
  const isPlaceholderVisible = inputValue === "" && !isInputFocused;

  useEffect(() => {
    if (!isPlaceholderVisible) return;

    const intervalId = setInterval(() => {
      setPlaceholderEmoji(getRandomFoodEmoji());
    }, 900);

    return () => clearInterval(intervalId);
  }, [isPlaceholderVisible]);

  const normalizedInput = normalizeItemInput(inputValue);
  const canAddItem = isValidNormalizedItem(normalizedInput);

  function handleSubmit() {
    if (!canAddItem) return;

    confetti(foodEmojis);

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setInputValue("");
    onAdd(normalizedInput);
  }

  return (
    <form
      className="w-full flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      <Input
        type="text"
        placeholder={placeholderEmoji}
        className="h-15 w-full text-center text-base placeholder:text-xl focus:placeholder:text-transparent"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onFocus={() => setIsInputFocused(true)}
        onBlur={() => setIsInputFocused(false)}
      />
      <ShoppingListButton
        type="submit"
        onNativeTap={canAddItem ? handleSubmit : undefined}
      >
        Add to cart
      </ShoppingListButton>
    </form>
  );
}

const listQuery = { names: { query: api.items.list, args: {} } };

export function Items({ releaseStartupWatch }: { releaseStartupWatch: () => void }) {
  const [actionError, setActionError] = useState<string>();
  const { confetti } = useEmojiParticles();
  const result = useQueries(listQuery).names;
  useEffect(() => {
    releaseStartupWatch();
  }, [releaseStartupWatch]);
  const names: string[] | undefined = result instanceof Error ? undefined : result;
  const items = useMemo(() => names?.toSorted((a, b) => a.localeCompare(b)), [names]);
  const addItem = useMutation(api.items.add).withOptimisticUpdate((store, { name }) => {
    const current = store.getQuery(api.items.list, {});
    if (current && !current.includes(name)) store.setQuery(api.items.list, {}, [...current, name]);
  });
  const removeItem = useMutation(api.items.remove).withOptimisticUpdate((store, { name }) => {
    const current = store.getQuery(api.items.list, {});
    if (current) store.setQuery(api.items.list, {}, current.filter((item) => item !== name));
  });

  function mutateItem(item: string, type: "add" | "delete") {
    setActionError(undefined);
    const action = type === "add" ? addItem : removeItem;
    void action({ name: item }).catch(() => {
      setActionError(type === "add"
        ? "Couldn't add the item. Please try again."
        : "Couldn't remove the item. Please try again.");
    });
  }

  function handleRemove(item: string) {
    const isLastItem = items?.length === 1;

    if (isLastItem) {
      confetti(foodEmojis, 1000);
    } else {
      confetti(["✅", "🎉", "🤝", "💚", "👍"]);
    }

    mutateItem(item, "delete");
  }

  if (items === undefined) return null;

  return (
    <>
      <img
        alt=""
        width={300}
        height={234}
        sizes="(max-width: 332px) calc(100vw - 2rem), 300px"
        srcSet={`${hero300} 300w, ${hero500} 500w`}
        src={hero500}
      />
      <AddItemForm onAdd={(item) => mutateItem(item, "add")} />
      {actionError && <p>{actionError}</p>}
      <div className="flex gap-5 flex-wrap" onClickCapture={preventAmbiguousItemClick}>
        {items.map((item) => (
          <motion.div
            key={item}
            className="grow"
            data-shopping-list-item
            layout
            layoutDependency={items}
            transition={itemLayoutTransition}
          >
            <ShoppingListButton
              type="button"
              variant="neutral"
              onClick={() => handleRemove(item)}
              onNativeTap={() => handleRemove(item)}
            >
              <motion.span
                layout="position"
                layoutDependency={items}
                transition={itemLayoutTransition}
              >
                {item}
              </motion.span>
            </ShoppingListButton>
          </motion.div>
        ))}
      </div>
    </>
  );
}
