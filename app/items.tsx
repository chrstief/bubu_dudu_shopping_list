"use client";
import {
  type ComponentProps,
  type MouseEvent,
  useEffect,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import { motion, type Transition } from "motion/react";
import { addItem, removeItem } from "./actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { foodEmojis, getRandomFoodEmoji } from "./foodEmojis";
import { isValidNormalizedItem, normalizeItemInput } from "@/lib/itemValidation";
import { useEmojiParticles } from "@/components/emoji-particles/emoji-particles";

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

  function mutateItem(item: string, type: "add" | "delete") {
    setActionError(undefined);
    startTransition(async () => {
      updateOptimisticItems({ payload: item, type });
      const action = type === "add" ? addItem : removeItem;

      // When the transition settles, useOptimistic falls back to the server list.
      try {
        const result = await action(item);
        if (result?.error) setActionError(result.error);
      } catch {
        setActionError(
          type === "add"
            ? "Couldn't add the item. Please try again."
            : "Couldn't remove the item. Please try again.",
        );
      }
    });
  }

  function handleSubmit() {
    if (!canAddItem) return;

    confetti(foodEmojis);

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setInputValue("");
    mutateItem(normalizedInput, "add");
  }

  function handleRemove(item: string) {
    const isLastItem = optimisticItems.length === 1;

    if (isLastItem) {
      confetti(foodEmojis, 1000);
    } else {
      confetti(["✅", "🎉", "🤝", "💚", "👍"]);
    }

    mutateItem(item, "delete");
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
      <div className="flex gap-5 flex-wrap" onClickCapture={preventAmbiguousItemClick}>
        {optimisticItems.map((item) => (
          <motion.div
            key={item}
            className="grow"
            data-shopping-list-item
            layout
            layoutDependency={optimisticItems}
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
                layoutDependency={optimisticItems}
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
