export function shopListingKey(item: {
  id: string;
  slug?: string | null;
}): string {
  return item.slug || item.id;
}

export function findShopListingKey(
  items: { id: string; slug?: string | null }[],
  hash: string,
): string | null {
  const trimmed = hash.replace(/^#/, '');
  if (!trimmed) return null;
  const match = items.find((i) => i.slug === trimmed || i.id === trimmed);
  return match ? shopListingKey(match) : null;
}
