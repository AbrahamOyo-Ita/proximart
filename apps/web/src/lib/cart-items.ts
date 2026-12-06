import type { CartItem, Product } from "@proximart/shared";

/**
 * Turn a listing into a cart line. Price is copied at the moment of adding —
 * that is the whole point of `unit_price_kobo` on CartItem: the cart must not
 * silently re-price itself while a customer is deciding.
 */
export function cartItemFromProduct(product: Product, quantity = 1): Omit<CartItem, "id"> {
  const image = product.images[0];
  return {
    item_kind: "product",
    item_id: product.id,
    slug: product.slug,
    name: product.name,
    image_url: image?.url ?? "",
    unit_price_kobo: product.price_kobo,
    quantity,
    store_id: product.store_id,
    store_name: product.store_name,
    max_quantity: Math.max(1, product.stock),
    price_unit: "item",
    starts_on: null,
    ends_on: null,
  };
}

export type CartStoreGroup = {
  storeId: string | null;
  storeName: string;
  items: CartItem[];
  subtotalKobo: number;
};

/** Group cart lines by store, preserving the order stores were first seen. */
export function groupCartByStore(items: CartItem[]): CartStoreGroup[] {
  const groups = new Map<string, CartStoreGroup>();

  for (const item of items) {
    const key = item.store_id ?? "private-seller";
    const existing = groups.get(key);
    if (existing) {
      existing.items.push(item);
      existing.subtotalKobo += item.unit_price_kobo * item.quantity;
      continue;
    }
    groups.set(key, {
      storeId: item.store_id,
      storeName: item.store_name ?? "Private seller",
      items: [item],
      subtotalKobo: item.unit_price_kobo * item.quantity,
    });
  }

  return [...groups.values()];
}
