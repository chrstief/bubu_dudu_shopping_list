"use client";
import {
  type ComponentProps,
  useEffect,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { addItem, removeItem } from "./actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { foodEmojis, getRandomFoodEmoji } from "./foodEmojis";
import { isValidNormalizedItem, normalizeItemInput } from "@/lib/itemValidation";
import { useEmojiParticles } from "@/components/emoji-particles/emoji-particles";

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
        size="xl"
        className="w-full group-active:translate-x-boxShadowX group-active:translate-y-boxShadowY group-active:shadow-none"
      />
      {onNativeTap && (
        // A direct tap lets the native switch provide the system haptic.
        // The button remains the keyboard and assistive technology control.
        <input
          ref={enableNativeSwitch}
          type="checkbox"
          hidden
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-auto opacity-0 [clip-path:inset(0_round_var(--radius-base))]"
          onInput={onNativeTap}
        />
      )}
    </div>
  );
}

export function Items({ items }: { items: string[] }) {
  const [inputValue, setInputValue] = useState("");
  const [actionError, setActionError] = useState<string>();
  const [placeholderEmoji, setPlaceholderEmoji] = useState(foodEmojis[0]);
  const { confetti } = useEmojiParticles();
  const reduceMotion = useReducedMotion();
  const [, startTransition] = useTransition();
  const [optimisticItems, updateOptimisticItems] = useOptimistic(
    items,
    (previous, action: { payload: string; type: "add" | "delete" }) => {
      switch (action.type) {
        case "add":
          if (previous.includes(action.payload)) {
            return previous;
          }
          return [...previous, action.payload].toSorted((a, b) =>
            a.localeCompare(b),
          );
        case "delete":
          return previous.filter((item) => item !== action.payload);
      }
    },
  );

  useEffect(() => {
    const intervalId = setInterval(() => {
      setPlaceholderEmoji(getRandomFoodEmoji());
    }, 900);

    return () => clearInterval(intervalId);
  }, []);

  const normalizedInput = normalizeItemInput(inputValue);
  const canAddItem = isValidNormalizedItem(normalizedInput);

  function handleSubmit() {
    if (!canAddItem) return;

    confetti(foodEmojis);

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setInputValue("");
    setActionError(undefined);
    startTransition(async () => {
      updateOptimisticItems({ payload: normalizedInput, type: "add" });
      const result = await addItem(normalizedInput);
      if (result?.error) setActionError(result.error);
    });
  }

  function handleRemove(item: string) {
    const isLastItem = optimisticItems.length === 1;

    if (isLastItem) {
      confetti(foodEmojis, 1000);
    } else {
      confetti(["✅", "🎉", "🤝", "💚", "👍"]);
    }

    setActionError(undefined);
    startTransition(async () => {
      updateOptimisticItems({ payload: item, type: "delete" });
      const result = await removeItem(item);
      if (result?.error) setActionError(result.error);
    });
  }

  return (
    <>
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
          className="w-full text-center placeholder:text-xl focus:placeholder:text-transparent"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
        />
        <ShoppingListButton
          type="submit"
          onNativeTap={canAddItem ? handleSubmit : undefined}
        >
          Add to cart
        </ShoppingListButton>
      </form>
      {actionError && <p role="alert">{actionError}</p>}
      <div className="flex gap-5 flex-wrap">
        {/* Keep exiting items in the flex flow while they fade so neighboring tap targets stay in place. */}
        <AnimatePresence initial={false}>
          {optimisticItems.map((item) => (
            <motion.div
              key={item}
              className="grow"
              initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{
                opacity: 0,
                y: reduceMotion ? 0 : -4,
                transition: { duration: 0.12, ease: "easeIn" },
              }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <ShoppingListButton
                type="button"
                variant="neutral"
                onClick={() => handleRemove(item)}
                onNativeTap={() => handleRemove(item)}
              >
                {item}
              </ShoppingListButton>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
