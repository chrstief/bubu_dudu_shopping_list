import {
  type ComponentProps,
  type MouseEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { LoaderCircle } from "lucide-react";
import { motion, type Transition, useReducedMotion } from "motion/react";
import { useMutation, useQueries } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { foodEmojis, getRandomFoodEmoji } from "./foodEmojis";
import { isValidNormalizedItem, normalizeItemInput } from "@/lib/itemValidation";
import { useEmojiParticles } from "@/components/emoji-particles/emoji-particles";

const itemLayoutDuration = 220;
const itemRevealInterval = 150;
const itemRevealLayoutDuration = 120;
const itemLayoutTransition = {
  layout: { duration: itemLayoutDuration / 1000, ease: "easeOut" },
} satisfies Transition;
const itemRevealTransition = {
  layout: { ...itemLayoutTransition.layout, duration: itemRevealLayoutDuration / 1000 },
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

function ShoppingListLoading() {
  const [showSpinner, setShowSpinner] = useState(false);

  useEffect(() => {
    const timeoutId = setTimeout(() => setShowSpinner(true), 500);
    return () => clearTimeout(timeoutId);
  }, []);

  return (
    <>
      <p role="status" className="sr-only">Loading shopping list…</p>
      {showSpinner && (
        <span aria-hidden="true" className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
          <LoaderCircle className="size-6 motion-safe:animate-spin" />
        </span>
      )}
    </>
  );
}

function ShoppingList({ items, onRemove }: { items: string[]; onRemove: (item: string) => void }) {
  const reduceMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const [{ pendingItems, entry }, setReveal] = useState<{
    pendingItems: string[];
    entry?: {
      item: string;
      itemsBeforeEntry: string[];
      previousListHeight?: number;
      startsNewRow?: boolean;
    };
  }>(() => ({
    pendingItems: reduceMotion ? [] : items.slice(1),
  }));
  const enteringItem = entry?.item;
  const currentItems = useMemo(() => new Set(items), [items]);
  const hasPendingItems = pendingItems.length > 0;

  if (
    pendingItems.some((item) => !currentItems.has(item)) ||
    (enteringItem !== undefined && !currentItems.has(enteringItem))
  ) {
    setReveal({
      pendingItems: pendingItems.filter((item) => currentItems.has(item)),
      entry: entry && currentItems.has(entry.item) ? entry : undefined,
    });
  }

  const layoutItems = useMemo(() => {
    if (pendingItems.length === 0) return items;

    const pending = new Set(pendingItems);
    return items.filter((item) => !pending.has(item));
  }, [items, pendingItems]);

  const isRevealLayout = entry?.itemsBeforeEntry === items;
  const previousListHeight = entry?.previousListHeight;

  useLayoutEffect(() => {
    if (enteringItem !== undefined) {
      const list = listRef.current;
      const lastItem = list?.lastElementChild;
      if (
        isRevealLayout && list && previousListHeight !== undefined &&
        lastItem?.getAttribute("data-shopping-list-item") === enteringItem &&
        lastItem.getBoundingClientRect().top - list.getBoundingClientRect().top >= previousListHeight
      ) {
        // This item sits below the space occupied by the previous rows.
        setReveal(({ pendingItems, entry }) => ({
          pendingItems,
          entry: entry && { ...entry, startsNewRow: true },
        }));
      }

      // An item joins the layout before it becomes visible. A new reflow restarts this wait.
      const timeoutId = setTimeout(() => {
        setReveal(({ pendingItems }) => ({ pendingItems }));
      }, isRevealLayout ? itemRevealLayoutDuration : itemLayoutDuration);
      return () => clearTimeout(timeoutId);
    }

    if (!hasPendingItems) return;

    const timeoutId = setTimeout(() => {
      const list = listRef.current;
      const listBounds = list?.getBoundingClientRect();
      const previousListHeight = list && listBounds
        ? Array.from(list.children).reduce((height, item) => (
          Math.max(height, item.getBoundingClientRect().bottom - listBounds.top)
        ), listBounds.height)
        : undefined;

      setReveal(({ pendingItems }) => {
        const [item, ...remainingItems] = pendingItems;
        return { pendingItems: remainingItems, entry: { item, itemsBeforeEntry: items, previousListHeight } };
      });
    }, itemRevealInterval - itemRevealLayoutDuration);
    return () => clearTimeout(timeoutId);
  }, [enteringItem, hasPendingItems, isRevealLayout, items, layoutItems, previousListHeight]);

  const layoutTransition = isRevealLayout ? itemRevealTransition : itemLayoutTransition;
  const fadingItem = isRevealLayout && entry?.startsNewRow ? enteringItem : undefined;

  return (
    <div ref={listRef} className="flex gap-5 flex-wrap" onClickCapture={preventAmbiguousItemClick}>
      {layoutItems.map((item) => (
        <motion.div
          key={item}
          className={item === enteringItem && item !== fadingItem ? "grow invisible" : "grow"}
          data-shopping-list-item={item}
          layout
          layoutDependency={layoutItems}
          transition={layoutTransition}
          style={item === fadingItem
            ? { animation: `shopping-list-row-enter ${itemRevealLayoutDuration}ms ease-out` }
            : undefined}
        >
          <ShoppingListButton
            type="button"
            variant="neutral"
            onClick={() => onRemove(item)}
            onNativeTap={() => onRemove(item)}
          >
            <motion.span
              layout="position"
              layoutDependency={layoutItems}
              transition={layoutTransition}
            >
              {item}
            </motion.span>
          </ShoppingListButton>
        </motion.div>
      ))}
    </div>
  );
}

const listQuery = { names: { query: api.items.list, args: {} } };

export function Items() {
  const [inputValue, setInputValue] = useState("");
  const [actionError, setActionError] = useState<string>();
  const [placeholderEmoji, setPlaceholderEmoji] = useState(foodEmojis[0]);
  const { confetti } = useEmojiParticles();
  const result = useQueries(listQuery).names;
  const names: string[] | undefined = result instanceof Error ? undefined : result;
  const items = useMemo(() => names?.toSorted((a, b) => a.localeCompare(b)), [names]);
  const isLoading = items === undefined;
  const addItem = useMutation(api.items.add).withOptimisticUpdate((store, { name }) => {
    const current = store.getQuery(api.items.list, {});
    if (current && !current.includes(name)) store.setQuery(api.items.list, {}, [...current, name]);
  });
  const removeItem = useMutation(api.items.remove).withOptimisticUpdate((store, { name }) => {
    const current = store.getQuery(api.items.list, {});
    if (current) store.setQuery(api.items.list, {}, current.filter((item) => item !== name));
  });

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
    const action = type === "add" ? addItem : removeItem;
    void action({ name: item }).catch(() => {
      setActionError(type === "add"
        ? "Couldn't add the item. Please try again."
        : "Couldn't remove the item. Please try again.");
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
    const isLastItem = items?.length === 1;

    if (isLastItem) {
      confetti(foodEmojis, 1000);
    } else {
      confetti(["✅", "🎉", "🤝", "💚", "👍"]);
    }

    mutateItem(item, "delete");
  }

  if (result instanceof Error) {
    return <p role="alert">Couldn't load the shopping list. Check the Convex deployment.</p>;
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
      {isLoading && <ShoppingListLoading />}
      {actionError && <p role="alert">{actionError}</p>}
      {!isLoading && <ShoppingList items={items} onRemove={handleRemove} />}
    </>
  );
}
