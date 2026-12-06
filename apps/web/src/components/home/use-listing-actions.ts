"use client";

import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { Product, UsedItem } from "@proximart/shared";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useUiStore } from "@/stores/ui-store";
import { useCartActions } from "@/components/cart/use-cart-actions";

/**
 * Everything a listing card can do, wired once for the whole page.
 *
 * Browsing, adding to cart and opening a card need no account. Saving and
 * making an offer do: those open the sign-in sheet with the matching headline
 * and finish the action afterwards.
 */
export function useListingActions() {
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const { addProduct } = useCartActions();
  const savedIds = useUiStore((state) => state.savedIds);
  const toggleSaved = useUiStore((state) => state.toggleSaved);

  const onFavorite = useCallback(
    (id: string) => {
      const wasSaved = useUiStore.getState().savedIds.includes(id);
      requireAuth({ type: "save", target: "this" }, () => {
        toggleSaved(id);
        toast.success(wasSaved ? "Removed from saved" : "Saved", {
          description: wasSaved
            ? "You can save it again any time."
            : "Find everything you saved in your account.",
        });
      });
    },
    [requireAuth, toggleSaved],
  );

  const onAddToCart = useCallback(
    (product: Product) => {
      addProduct(product);
    },
    [addProduct],
  );

  const onMakeOffer = useCallback(
    (item: UsedItem) => {
      requireAuth({ type: "make_offer", target: item.title }, () => {
        // The offer composer ships with listing detail; until then the signed-in
        // customer lands on the used listings they were browsing.
        router.push("/explore?tab=used");
        toast.success("You can make an offer once the seller replies", {
          description: "Offers are written in the listing conversation.",
        });
      });
    },
    [requireAuth, router],
  );

  return { savedIds, onFavorite, onAddToCart, onMakeOffer };
}
