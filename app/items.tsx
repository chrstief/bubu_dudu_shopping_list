"use client";
import {
  type ComponentProps,
  useEffect,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import { addItem, removeItem } from "./actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWebHaptics } from "web-haptics/react";
import { foodEmojis, getRandomFoodEmoji } from "./foodEmojis";
import { isValidNormalizedItem, normalizeItemInput } from "@/lib/itemValidation";
import { useEmojiParticles } from "@/components/emoji-particles/emoji-particles";

function enableNativeSwitch(input: HTMLInputElement | null) {
  if (
    input &&
    "switch" in input &&
    navigator.maxTouchPoints > 0 &&
    typeof navigator.vibrate !== "function"
  ) {
    input.setAttribute("switch", "");
    input.hidden = false;
  }
}

function ShoppingListButton({
  className,
  onNativeTap,
  ...props
}: Pick<ComponentProps<typeof Button>, "children" | "type" | "onClick" | "variant"> & {
  className?: string;
  onNativeTap?: () => void;
}) {
  return (
    <div className={`group relative ${className ?? ""}`}>
      <Button
        {...props}
        size="xl"
        className="w-full group-active:translate-x-boxShadowX group-active:translate-y-boxShadowY group-active:shadow-none"
      />
      {onNativeTap && (
        // Safari's system haptic requires a direct tap on the native switch.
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
  const [placeholderEmoji, setPlaceholderEmoji] = useState(foodEmojis[0]);
  const { trigger, isSupported: supportsVibration } = useWebHaptics();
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

  function handleSubmit() {
    if (!canAddItem) return;

    if (supportsVibration) trigger("success");
    confetti(foodEmojis);

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setInputValue("");
    startTransition(() => {
      updateOptimisticItems({ payload: normalizedInput, type: "add" });
      addItem(normalizedInput);
    });
  }

  function handleRemove(item: string) {
    const isLastItem = optimisticItems.length === 1;
    if (supportsVibration) trigger(isLastItem ? "buzz" : "success");

    if (isLastItem) {
      confetti(foodEmojis, 1000);
    } else {
      confetti(["✅", "🎉", "🤝", "💚", "👍"]);
    }

    startTransition(() => {
      updateOptimisticItems({ payload: item, type: "delete" });
      removeItem(item);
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
      <div className="flex gap-5 flex-wrap">
        {optimisticItems.map((item) => (
          <ShoppingListButton
            key={item}
            type="button"
            className="grow"
            variant="neutral"
            onClick={() => handleRemove(item)}
            onNativeTap={() => handleRemove(item)}
          >
            {item}
          </ShoppingListButton>
        ))}
      </div>
    </>
  );
}
