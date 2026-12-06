"use client";

import { cn } from "@proximart/ui";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/features/cart/queries";
import { useUiStore } from "@/stores/ui-store";

/** Cart trigger with a live count. Orange is reserved for exactly this. */
export function CartButton({ className }: { className?: string }) {
  const setCartOpen = useUiStore((state) => state.setCartOpen);
  const itemCount = useCart().cart.itemCount;

  return (
    <button
      type="button"
      onClick={() => setCartOpen(true)}
      aria-label={itemCount > 0 ? `Cart, ${itemCount} items` : "Cart, empty"}
      className={cn(
        "relative flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none",
        className,
      )}
    >
      <ShoppingBag aria-hidden="true" className="size-5" strokeWidth={1.75} />
      {itemCount > 0 ? (
        <span className="tabular absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-ink">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      ) : null}
    </button>
  );
}
