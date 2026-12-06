"use client";

import { toast, type ExternalToast } from "sonner";
import { useCallback } from "react";
import type { Product } from "@proximart/shared";
import { useAddToCart, useUpdateCartQuantity } from "@/features/cart/queries";
import { useUiStore } from "@/stores/ui-store";
import { cartItemFromProduct } from "@/lib/cart-items";

/**
 * The cart's write path, with the feedback every mutation owes the customer:
 * a toast that says what happened and a way to see or undo it.
 */
export function useCartActions() {
  const addToCart = useAddToCart();
  const updateQuantity = useUpdateCartQuantity();
  const setCartOpen = useUiStore((state) => state.setCartOpen);

  const addProduct = useCallback(
    (product: Product, quantity = 1) => {
      addToCart.mutate(cartItemFromProduct(product, quantity), {
        onSuccess: () => {
          toast.success(`Added to cart`, {
            description: product.name,
            action: { label: "View cart", onClick: () => setCartOpen(true) },
          });
        },
        onError: () => {
          toast.error("That did not add to your cart", {
            description: "Nothing was charged. Try again in a moment.",
          });
        },
      });
    },
    [addToCart, setCartOpen],
  );

  const changeQuantity = useCallback(
    (id: string, quantity: number, options?: ExternalToast) => {
      if (quantity <= 0) return;
      updateQuantity.mutate(
        { id, quantity },
        {
          onError: () => {
            toast.error("Could not update the quantity", options);
          },
        },
      );
    },
    [updateQuantity],
  );

  return {
    addProduct,
    changeQuantity,
    isAdding: addToCart.isPending,
  };
}
