'use client';

import Link from 'next/link';
import React, { useMemo, useState } from 'react';

import { RichText } from '@/app/_components/cms/RichText';
import { ShopBuyStrip } from '@/app/_components/shop/catalog/ShopBuyStrip';
import type { ExtendedMerch } from '@/app/_types/extended-payload-types';
import {
  colorsForSizeInCatalog,
  colorUnavailable,
  sizesInVariantCatalog,
  sizeUnavailable,
  variantRequiresColor,
} from '@/utilities/merchVariants';
import { TSHIRT_SIZES } from '@/utilities/productVariants';

import AddToCartButton from '../AddToCartButton';
import { ProductGallery } from '../ProductGallery';
import { buildProductGallerySlides } from '../ProductGallery/buildSlides';

type MerchListingProps = {
  product: ExtendedMerch;
  /** Tighter spacing when embedded in the shop board expand panel. */
  compact?: boolean;
  /** Shop board open row: split columns with a full-height divider. */
  embedded?: boolean;
  backHref?: string;
};

export default function MerchListing({
  product,
  compact = false,
  embedded = false,
  backHref,
}: MerchListingProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');

  const { title, description, images, price, mainImage, itemType, variants } =
    product;

  const slides = useMemo(
    () =>
      buildProductGallerySlides({
        primary: mainImage,
        extraImages: images,
        title,
        primaryAlt: 'product image',
      }),
    [mainImage, images, title],
  );

  const cmsVariants = variants && variants.length > 0 ? variants : null;
  const useCmsVariants = itemType === 'clothing' && Boolean(cmsVariants);
  const needsColor = cmsVariants ? variantRequiresColor(cmsVariants) : false;
  const catalogSizes = cmsVariants
    ? sizesInVariantCatalog(cmsVariants).filter(
        (size) => !sizeUnavailable(cmsVariants, size),
      )
    : TSHIRT_SIZES;
  const colorsForSize =
    cmsVariants && selectedSize
      ? colorsForSizeInCatalog(cmsVariants, selectedSize).filter(
          (color) => !colorUnavailable(cmsVariants, selectedSize, color),
        )
      : [];

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    setSelectedColor('');
  };

  const isClothingItem = itemType === 'clothing';
  const needsColorForSelection = Boolean(
    useCmsVariants && needsColor && selectedSize && colorsForSize.length > 0,
  );
  const variantReady =
    isClothingItem &&
    selectedSize &&
    (!useCmsVariants || !needsColorForSelection || selectedColor);
  const singleStockSoldOut =
    isClothingItem &&
    !useCmsVariants &&
    typeof product.stockQuantity === 'number' &&
    product.stockQuantity <= 0;

  const isCatalogItemPage = Boolean(embedded && backHref);
  const anchorId = product.slug || product.id;
  const sizeGroupId = `size-${anchorId}`;
  const colorGroupId = `color-${anchorId}`;

  const optionButtonClass = (selected: boolean) =>
    selected ? 'btn-outline btn-on' : 'btn-outline';

  const showSizeOptions =
    (isClothingItem &&
      useCmsVariants &&
      cmsVariants &&
      catalogSizes.length > 0) ||
    (isClothingItem && !useCmsVariants && !singleStockSoldOut);

  const gridGap = embedded
    ? 'gap-4 lg:grid-cols-2 lg:gap-0'
    : compact
      ? 'gap-6 lg:grid-cols-2 lg:gap-8'
      : 'gap-8 lg:grid-cols-2 lg:gap-12';

  const galleryColumnClass = embedded
    ? 'min-w-0 pt-8 pb-0 lg:self-stretch lg:border-r lg:border-brand-gray lg:py-12 lg:pr-8'
    : 'min-w-0 self-stretch';

  const copyColumnClass = embedded
    ? 'min-w-0 space-y-4 pt-0 pb-8 lg:py-12 lg:pl-8'
    : 'min-w-0 space-y-4';

  return (
    <div
      id={compact || isCatalogItemPage ? undefined : anchorId}
      className={compact || isCatalogItemPage ? '' : 'scroll-mt-24'}
    >
      <div className={`grid items-start lg:items-stretch ${gridGap}`}>
        <div className={galleryColumnClass}>
          <ProductGallery slides={slides} />
        </div>

        <div className={copyColumnClass}>
          <div className="flex items-baseline justify-between gap-4">
            {itemType ? (
              <p className="catalog-meta text-sm capitalize tracking-[0.04em] lg:text-base">
                {itemType}
              </p>
            ) : (
              <span />
            )}
            {backHref ? (
              <Link href={backHref} className="chrome-dismiss shrink-0">
                Back
              </Link>
            ) : null}
          </div>

          <h2 className="listing-title max-w-[90%]">{title}</h2>

          {showSizeOptions ? (
            <div className="space-y-4">
              {isClothingItem && useCmsVariants && cmsVariants ? (
                <>
                  <div>
                    <p id={sizeGroupId} className="commerce-label mb-2">
                      Size
                    </p>
                    <div
                      className="flex flex-wrap gap-2"
                      role="group"
                      aria-labelledby={sizeGroupId}
                    >
                      {catalogSizes.map((size) => {
                        const selected = selectedSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleSizeSelect(size)}
                            className={optionButtonClass(selected)}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {needsColor && selectedSize && colorsForSize.length > 0 ? (
                    <div>
                      <p id={colorGroupId} className="commerce-label mb-2">
                        Color
                      </p>
                      <div
                        className="flex flex-wrap gap-2"
                        role="group"
                        aria-labelledby={colorGroupId}
                      >
                        {colorsForSize.map((color) => {
                          const selected = selectedColor === color;
                          return (
                            <button
                              key={color}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setSelectedColor(color)}
                              className={optionButtonClass(selected)}
                            >
                              {color}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </>
              ) : null}

              {isClothingItem && !useCmsVariants && !singleStockSoldOut ? (
                <div>
                  <p id={sizeGroupId} className="commerce-label mb-2">
                    Size
                  </p>
                  <div
                    className="flex flex-wrap gap-2"
                    role="group"
                    aria-labelledby={sizeGroupId}
                  >
                    {catalogSizes.map((size) => {
                      const selected = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setSelectedSize(size)}
                          className={optionButtonClass(selected)}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <ShopBuyStrip price={price}>
            <AddToCartButton
              item={product}
              type="merch"
              selectedVariant={
                isClothingItem && !useCmsVariants ? selectedSize : undefined
              }
              selectedVariantSize={
                useCmsVariants && selectedSize ? selectedSize : undefined
              }
              selectedVariantColor={
                useCmsVariants && selectedColor ? selectedColor : undefined
              }
              disabled={isClothingItem && !variantReady}
            />
          </ShopBuyStrip>

          {description ? (
            <RichText
              content={description}
              className="listing-copy [&_.payload-richtext>:last-child]:mb-0"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
