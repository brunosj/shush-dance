import { shopListingKey } from './shopListingKey';

export function shopItemHref(
  kind: 'merch' | 'release',
  item: { id: string; slug?: string | null },
): string {
  const segment = shopListingKey(item);
  return kind === 'release' ? `/releases/${segment}` : `/shop/${segment}`;
}
