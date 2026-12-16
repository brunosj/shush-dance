export type ShopGridPair<T> = {
  items: T[];
  pairIndex: number;
};

/** Two teaser cells per board row. */
export function buildShopPairs<T>(items: T[]): ShopGridPair<T>[] {
  const pairs: ShopGridPair<T>[] = [];
  for (let i = 0; i < items.length; i += 2) {
    pairs.push({ items: items.slice(i, i + 2), pairIndex: i / 2 });
  }
  return pairs;
}
