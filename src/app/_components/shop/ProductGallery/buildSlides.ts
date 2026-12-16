import {
  getMediaBlurDataURL,
  resolveMediaResource,
  resolveMediaUrl,
} from '@/app/_utilities/getMediaUrl';
import type { Media } from '@/payload/payload-types';

export type ProductGallerySlide = {
  fullSrc: string;
  thumbSrc: string;
  alt: string;
  media?: Media | null;
  blurDataURL?: string | null;
};

type ImageRow = { image?: string | Media | null };

function mediaFrom(resource: string | Media | null | undefined): Media | null {
  if (resource && typeof resource !== 'string') return resource;
  return null;
}

export function buildProductGallerySlides({
  primary,
  extraImages,
  title,
  primaryAlt = 'artwork',
}: {
  primary: string | Media | null | undefined;
  extraImages?: ImageRow[] | null;
  title: string;
  primaryAlt?: string;
}): ProductGallerySlide[] {
  const slides: ProductGallerySlide[] = [];

  if (primary) {
    const full =
      typeof primary === 'string'
        ? resolveMediaUrl(primary)
        : resolveMediaResource(primary);
    const thumb =
      typeof primary === 'string'
        ? resolveMediaUrl(primary)
        : resolveMediaResource(primary, 'card');
    if (full) {
      const media = mediaFrom(primary);
      slides.push({
        fullSrc: full,
        thumbSrc: thumb || full,
        alt: `${title} ${primaryAlt}`,
        media,
        blurDataURL: getMediaBlurDataURL(media ?? undefined),
      });
    }
  }

  for (const row of extraImages ?? []) {
    const resource = row?.image;
    if (!resource) continue;
    const full =
      typeof resource === 'string'
        ? resolveMediaUrl(resource)
        : resolveMediaResource(resource);
    if (!full) continue;
    const thumb =
      typeof resource === 'string'
        ? resolveMediaUrl(resource)
        : resolveMediaResource(resource, 'thumb');
    const media = mediaFrom(resource);
    slides.push({
      fullSrc: full,
      thumbSrc: thumb || full,
      alt: `${title} — view`,
      media,
      blurDataURL: getMediaBlurDataURL(media ?? undefined),
    });
  }

  return slides;
}
