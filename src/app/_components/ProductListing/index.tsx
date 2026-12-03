'use client';

import 'yet-another-react-lightbox/styles.css';

import React, { useState } from 'react';
import Lightbox from 'yet-another-react-lightbox';

import type { Media } from '../../../payload/payload-types';
import { TSHIRT_SIZES } from '../../../utilities/productVariants';
import type {
  ExtendedMerch,
  ExtendedRelease,
} from '../../_types/extended-payload-types';
import {
  getMediaBlurDataURL,
  resolveMediaResource,
  resolveMediaUrl,
} from '../../_utilities/getMediaUrl';
import AddToCartButton from '../AddToCartButton';
import { CMSImage } from '../CMSImage';
import { RichText } from '../RichText';

interface ProductListingProps {
  product: ExtendedMerch | ExtendedRelease;
  type: 'merch' | 'release';
}

const ProductListing: React.FC<ProductListingProps> = ({ product, type }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>('');

  // Define available sizes for t-shirts
  const tshirtSizes = TSHIRT_SIZES;

  // Common properties
  const { title, description, images, price } = product;

  // Type-specific properties with type guards
  const isRelease = type === 'release';
  const isMerch = type === 'merch';

  const mainImageResource: string | Media | null | undefined = isRelease
    ? (product as ExtendedRelease).artwork
    : (product as ExtendedMerch).mainImage;

  const mainImageUrl =
    typeof mainImageResource === 'string'
      ? resolveMediaUrl(mainImageResource)
      : resolveMediaResource(mainImageResource, 'card');

  const mainImageFullUrl =
    typeof mainImageResource === 'string'
      ? resolveMediaUrl(mainImageResource)
      : resolveMediaResource(mainImageResource);

  const mainImageMedia =
    mainImageResource && typeof mainImageResource !== 'string'
      ? mainImageResource
      : null;
  const mainImageWidth =
    mainImageMedia?.sizes?.card?.width || mainImageMedia?.width || 800;
  const mainImageHeight =
    mainImageMedia?.sizes?.card?.height || mainImageMedia?.height || 800;

  // Release-specific data
  const releaseData = isRelease
    ? {
        artist: (product as ExtendedRelease).artist,
        catalogNumber: (product as ExtendedRelease).catalogNumber,
        releaseYear: (product as ExtendedRelease).releaseYear,
        tracks: (product as ExtendedRelease).tracks,
        credits: (product as ExtendedRelease).credits,
      }
    : null;

  // Merch-specific data
  const merchData = isMerch
    ? {
        itemType: (product as ExtendedMerch).itemType,
      }
    : null;

  const artistName = releaseData?.artist
    ? typeof releaseData.artist === 'string'
      ? releaseData.artist
      : releaseData.artist.artistName
    : undefined;

  const transformedImages = images?.map((img) => {
    const resource = img.image;
    const fullUrl =
      typeof resource === 'string'
        ? resolveMediaUrl(resource)
        : resolveMediaResource(resource);
    const thumbUrl =
      typeof resource === 'string'
        ? resolveMediaUrl(resource)
        : resolveMediaResource(resource, 'thumb');
    const media =
      resource && typeof resource !== 'string' ? resource : undefined;
    return {
      src: fullUrl,
      thumb: thumbUrl,
      alt: `${title} additional image`,
      blurDataURL: getMediaBlurDataURL(media),
    };
  });

  const lightboxSlides = [
    ...(mainImageFullUrl
      ? [{ src: mainImageFullUrl, alt: `${title} artwork` }]
      : []),
    ...(transformedImages ?? []).map(({ src, alt }) => ({ src, alt })),
  ];

  // Check if this item is clothing based on the structured itemType field
  const isClothingItem = merchData?.itemType === 'clothing';

  const handleThumbnailClick = (index: number) => {
    setActiveSlide(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
  };

  // Create anchor ID using slug or fallback to ID
  const anchorId = product.slug || product.id;
  const sizeSelectId = `size-${anchorId}`;

  return (
    <div
      id={anchorId}
      className="release-item scroll-mt-24 space-y-6 pt-3 lg:space-y-12 lg:pt-0"
    >
      <div className="lg:grid lg:grid-cols-2 lg:gap-12">
        {mainImageUrl && (
          <CMSImage
            src={mainImageUrl}
            alt={`${title} artwork`}
            media={mainImageMedia}
            width={mainImageWidth}
            height={mainImageHeight}
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="release-artwork h-auto w-full cursor-pointer"
            onClick={() => handleThumbnailClick(0)}
          />
        )}

        {/* Product Details */}
        <div className="lg:flex space-y-3 my-auto flex-col pt-6 lg:pt-0">
          <div className="space-y-2">
            <h2 className="release-title leading-snug">{title}</h2>
            <div className="flex items-center gap-3">
              {isRelease && artistName && (
                <h4 className="release-artist">{artistName}</h4>
              )}
              {isRelease &&
                releaseData?.catalogNumber &&
                releaseData?.releaseYear && (
                  <h4 className="release-catalog-number">
                    {releaseData.catalogNumber} - {releaseData.releaseYear}
                  </h4>
                )}
            </div>
            {price && price > 0 && (
              <div className="text-base lg:text-lg font-semibold">
                €{price.toFixed(2)}
              </div>
            )}
          </div>

          <div className="pt-3 my-auto">
            {/* Size selector for apparel items */}
            {isClothingItem && (
              <div className="mb-4 w-1/2">
                <label
                  htmlFor={sizeSelectId}
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Size
                </label>
                <select
                  id={sizeSelectId}
                  value={selectedSize}
                  onChange={(e) => setSelectedSize(e.target.value)}
                  className="text-sm block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                  required
                >
                  <option value="">Select a size</option>
                  {tshirtSizes.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <AddToCartButton
              item={product as any}
              type={type}
              selectedVariant={isClothingItem ? selectedSize : undefined}
              disabled={isClothingItem && !selectedSize}
            />
          </div>
        </div>
      </div>

      {/* Description */}
      {description ? (
        <div className="release-description">
          <RichText content={description} className="richTextSmallP" />
        </div>
      ) : null}

      {/* Credits (Release only) */}
      {isRelease && releaseData?.credits ? (
        <div className="release-credits">
          <h4 className="font-semibold mb-4">Credits</h4>
          <RichText content={releaseData.credits} className="richTextSmallP" />
        </div>
      ) : null}

      {/* Tracks (Release only) */}
      {isRelease && releaseData?.tracks && releaseData.tracks.length > 0 && (
        <div className="release-tracks">
          <h4 className="font-semibold text-sm">Tracks</h4>
          <ul className="list-disc list-inside">
            {releaseData.tracks.map((track, index) => {
              const trackName = typeof track === 'string' ? track : track.title;
              return <li key={index}>{trackName}</li>;
            })}
          </ul>
        </div>
      )}

      {/* Additional Images & Thumbnails */}
      {transformedImages && transformedImages.length > 0 && (
        <div className="pb-6">
          <h4 className="font-semibold mb-4">Images</h4>
          <div className="release-images flex flex-wrap gap-4">
            {transformedImages.map((img, index) => {
              const slideIndex = index + (mainImageFullUrl ? 1 : 0);
              const isActive = slideIndex === activeSlide;

              return (
                <CMSImage
                  key={index}
                  src={img.thumb}
                  alt={img.alt}
                  blurDataURL={img.blurDataURL}
                  width={96}
                  height={96}
                  className={`release-image h-24 w-24 shrink-0 cursor-pointer border object-cover ${
                    isActive ? 'border-purple-500' : 'border-transparent'
                  }`}
                  onClick={() => handleThumbnailClick(slideIndex)}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Lightbox Component */}
      <Lightbox
        open={lightboxOpen}
        close={closeLightbox}
        slides={lightboxSlides}
        index={activeSlide}
      />
    </div>
  );
};

export default ProductListing;
