import type { Merch } from '../payload/payload-types';
import { TSHIRT_SIZES } from './productVariants';

export type MerchVariantRow = NonNullable<Merch['variants']>[number];

export function merchHasVariants(
  item: Pick<Merch, 'itemType' | 'variants'>,
): boolean {
  return (
    item.itemType === 'clothing' &&
    Array.isArray(item.variants) &&
    item.variants.length > 0
  );
}

export function normalizeVariantColor(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function variantRequiresColor(variants: MerchVariantRow[]): boolean {
  return variants.some((row) => normalizeVariantColor(row.color).length > 0);
}

function rowSoldOut(row: MerchVariantRow): boolean {
  return typeof row.stockQuantity === 'number' && row.stockQuantity <= 0;
}

function rowsForSize(
  variants: MerchVariantRow[],
  size: string,
): MerchVariantRow[] {
  return variants.filter((row) => row.size === size);
}

function rowsForSizeColor(
  variants: MerchVariantRow[],
  size: string,
  color: string,
): MerchVariantRow[] {
  const c = normalizeVariantColor(color);
  return variants.filter(
    (row) => row.size === size && normalizeVariantColor(row.color) === c,
  );
}

export function findMerchVariantRow(
  variants: MerchVariantRow[],
  size: string,
  color: string,
): MerchVariantRow | undefined {
  const matches = rowsForSizeColor(variants, size, color);
  return matches[0];
}

export function variantDisplayLabel(size: string, color: string): string {
  const c = normalizeVariantColor(color);
  return c ? `${size} / ${c}` : size;
}

export function sizesInVariantCatalog(variants: MerchVariantRow[]): string[] {
  const set = new Set(variants.map((r) => r.size).filter(Boolean));
  return TSHIRT_SIZES.filter((s) => set.has(s));
}

export function colorsForSizeInCatalog(
  variants: MerchVariantRow[],
  size: string,
): string[] {
  const colors = new Set<string>();
  for (const row of rowsForSize(variants, size)) {
    const c = normalizeVariantColor(row.color);
    if (c) colors.add(c);
  }
  return [...colors].sort((a, b) => a.localeCompare(b));
}

/** Every row for this size has stock 0 (or no row). */
export function sizeUnavailable(
  variants: MerchVariantRow[],
  size: string,
): boolean {
  const rows = rowsForSize(variants, size);
  if (rows.length === 0) return true;
  return rows.every(rowSoldOut);
}

export function colorUnavailable(
  variants: MerchVariantRow[],
  size: string,
  color: string,
): boolean {
  const rows = rowsForSizeColor(variants, size, color);
  if (rows.length === 0) return true;
  return rows.every(rowSoldOut);
}

export function rowHasStock(row: MerchVariantRow, quantity: number): boolean {
  if (typeof row.stockQuantity !== 'number') return true;
  return row.stockQuantity >= quantity;
}

export function allMerchVariantsSoldOut(variants: MerchVariantRow[]): boolean {
  return variants.length > 0 && variants.every(rowSoldOut);
}
