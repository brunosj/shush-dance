'use client';

import 'yet-another-react-lightbox/styles.css';

import React, { useEffect, useMemo, useState } from 'react';
import Lightbox from 'yet-another-react-lightbox';

import { CMSImage } from '@/app/_components/cms/CMSImage';

import type { ProductGallerySlide } from './buildSlides';

type ProductGalleryProps = {
  slides: ProductGallerySlide[];
  /** Main image fit; thumbs stay cropped for clarity. */
  mainFit?: 'cover' | 'contain';
};

export function ProductGallery({
  slides,
  mainFit = 'cover',
}: ProductGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    if (lightboxIndex >= slides.length && slides.length > 0) {
      setLightboxIndex(0);
    }
  }, [lightboxIndex, slides.length]);

  const main = slides[0];
  const safeLightboxIndex = slides.length
    ? Math.min(lightboxIndex, slides.length - 1)
    : 0;

  const lightboxSlides = useMemo(
    () => slides.map((s) => ({ src: s.fullSrc, alt: s.alt })),
    [slides],
  );

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  if (!main) {
    return null;
  }

  return (
    <div className="min-w-0">
      <button
        type="button"
        className={`relative block aspect-square w-full cursor-zoom-in ${mainFit === 'contain' ? '' : 'bg-black/5'}`}
        onClick={() => openLightbox(0)}
        aria-label="View larger image"
      >
        <CMSImage
          src={main.fullSrc}
          alt={main.alt}
          media={main.media}
          blurDataURL={main.blurDataURL}
          fill
          sizes="(min-width: 1024px) 45vw, 100vw"
          className={mainFit === 'contain' ? 'object-contain' : 'object-cover'}
        />
      </button>

      {slides.length > 1 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {slides.map((slide, index) => (
            <button
              key={`${slide.fullSrc}-${index}`}
              type="button"
              className="relative size-[4.5rem] shrink-0 cursor-zoom-in overflow-hidden border-2 border-transparent transition-colors hover:border-brand-gray"
              onClick={() => openLightbox(index)}
              aria-label={`View image ${index + 1} of ${slides.length}`}
            >
              <CMSImage
                src={slide.thumbSrc}
                alt=""
                media={slide.media}
                fill
                sizes="72px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}

      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        index={safeLightboxIndex}
        slides={lightboxSlides}
        on={{
          view: ({ index }) => setLightboxIndex(index),
        }}
      />
    </div>
  );
}
