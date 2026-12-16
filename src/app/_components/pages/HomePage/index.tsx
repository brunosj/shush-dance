import React from 'react';

import RenderBlocks from '@/app/_components/cms/Blocks';
import { CMSImage } from '@/app/_components/cms/CMSImage';
import { RichText } from '@/app/_components/cms/RichText';
import EventListing from '@/app/_components/events/EventListing';
import ProductCard from '@/app/_components/shop/ProductCard';
import Button from '@/app/_components/ui/Button';
import { Reveal } from '@/app/_components/ui/Reveal';
import { resolveMediaResource } from '@/app/_utilities/getMediaUrl';
import {
  Event,
  Media,
  Merch,
  Page,
  Release,
  Social,
} from '@/payload/payload-types';
import { resolveCmsLink } from '@/utilities/resolveRichTextHref';

type PageOrLivePreview =
  | Page
  | { data?: Page | null; isLoading?: boolean }
  | null
  | undefined;

export interface HomePageProps {
  data: {
    /** Live preview wraps as `{ data: Page }`; server render passes `Page`. */
    page: PageOrLivePreview;
    socials: Social;
    events?: Event[];
    tierSoldByEventId?: Record<string, Record<string, number>>;
  };
}

function resolveRelationshipDoc<T extends Release | Merch>(
  value: string | T | null | undefined,
): T | null {
  if (value == null || typeof value === 'string') {
    return null;
  }
  return value;
}

function unwrapPage(page: PageOrLivePreview): Page | null {
  if (page == null) return null;
  // Live preview wraps as `{ data: Page, isLoading }` — not a Page doc.
  if ('data' in page && !('title' in page)) {
    return page.data ?? null;
  }
  return page as Page;
}

function EventsBlock({
  events,
  imageHover = true,
  headingDelay = 0,
  tierSoldByEventId = {},
}: {
  events: Event[];
  imageHover?: boolean;
  headingDelay?: number;
  tierSoldByEventId?: Record<string, Record<string, number>>;
}) {
  return (
    <div>
      <Reveal
        delay={headingDelay}
        variant="fadeUp"
        className="full-rule border-b border-brand-gray py-8"
      >
        <h2>{events.length > 1 ? 'Upcoming Events' : 'Upcoming Event'}</h2>
      </Reveal>
      {events.map((event, index) => (
        <Reveal
          key={event.id}
          className="full-rule border-b border-brand-gray py-8 lg:py-12"
          delay={headingDelay + 0.06 + index * 0.07}
          variant="fadeUp"
        >
          <ul className="list-none">
            <EventListing
              event={event}
              imageHover={imageHover}
              tierSoldCounts={tierSoldByEventId[event.id]}
            />
          </ul>
        </Reveal>
      ))}
    </div>
  );
}

function heroHeightVh(value: number | null | undefined): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 50;
  return Math.min(100, Math.max(10, Math.round(n)));
}

function HomeHero({ media, height }: { media: Media; height: number }) {
  const src = resolveMediaResource(media);
  if (!src) return null;

  const focalX = media.focalX ?? 50;
  const focalY = media.focalY ?? 50;

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{ height: `${height}vh` }}
    >
      <CMSImage
        src={src}
        alt={media.alt || ''}
        media={media}
        fill
        priority
        sizes="100vw"
        className="object-cover"
        style={{ objectPosition: `${focalX}% ${focalY}%` }}
      />
    </div>
  );
}

function FeaturedProductBlock({
  product,
  type,
  title,
  delay = 0,
}: {
  product: Release | Merch;
  type: 'release' | 'merch';
  title?: string;
  delay?: number;
}) {
  return (
    <Reveal
      className="full-rule space-y-6 border-b border-brand-gray py-10 lg:py-14"
      delay={delay}
      variant="fadeUp"
    >
      {title ? <h2>{title}</h2> : null}
      <ul className="list-none">
        <ProductCard product={product} type={type} />
      </ul>
    </Reveal>
  );
}

const HomePage: React.FC<HomePageProps> = ({ data }) => {
  const page = unwrapPage(data.page);
  const { events, socials, tierSoldByEventId } = data;

  const upcomingEvents = events
    ?.slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const featuredRelease = resolveRelationshipDoc<Release>(
    page?.featuredRelease,
  );
  const featuredMerch = resolveRelationshipDoc<Merch>(page?.featuredMerch);
  const heroMedia =
    page?.heroImage && typeof page.heroImage !== 'string'
      ? page.heroImage
      : null;

  if (!page) {
    return <p>Loading...</p>;
  }

  const catalog = page.showEventsFirst ? (
    <>
      {upcomingEvents && upcomingEvents.length > 0 && (
        <EventsBlock
          events={upcomingEvents}
          imageHover={false}
          tierSoldByEventId={tierSoldByEventId}
        />
      )}
      {featuredRelease && (
        <FeaturedProductBlock product={featuredRelease} type="release" />
      )}
      {featuredMerch && (
        <FeaturedProductBlock product={featuredMerch} type="merch" />
      )}
    </>
  ) : (
    <>
      {featuredRelease && (
        <FeaturedProductBlock
          product={featuredRelease}
          type="release"
          title="Announcing"
        />
      )}
      {featuredMerch && (
        <FeaturedProductBlock
          product={featuredMerch}
          type="merch"
          title="Latest merch"
        />
      )}
      {upcomingEvents && upcomingEvents.length > 0 && (
        <EventsBlock
          events={upcomingEvents}
          imageHover={false}
          tierSoldByEventId={tierSoldByEventId}
        />
      )}
    </>
  );

  return (
    <article>
      {heroMedia ? (
        <HomeHero media={heroMedia} height={heroHeightVh(page.heroHeight)} />
      ) : null}
      <div
        className={
          heroMedia
            ? 'site-gutter container mt-10 space-y-10 lg:mt-16 lg:space-y-16'
            : 'layout site-gutter container space-y-16 lg:space-y-24'
        }
      >
        <div className="max-w-3xl">
          <Reveal immediate variant="fadeUp">
            <RichText
              content={page.content}
              className="richText richTextManifesto font-display"
            />
          </Reveal>

          <Reveal immediate delay={0.1} variant="fadeIn">
            <RenderBlocks blocks={page.layout} />
          </Reveal>

          {socials && socials.items.length > 0 && (
            <nav className="mt-8">
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {socials.items.map((social, index) => {
                  const resolved = resolveCmsLink(social.link);
                  return (
                    <li key={social.id}>
                      <Reveal
                        immediate
                        delay={0.16 + index * 0.05}
                        variant="fadeUp"
                      >
                        <Button
                          href={resolved.href}
                          target={resolved.newTab ? '_blank' : ''}
                          label={resolved.label}
                          variant="text"
                          textStyles="catalog-meta normal-case"
                        />
                      </Reveal>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </div>

        <div className="full-rule border-t border-brand-gray">{catalog}</div>
      </div>
    </article>
  );
};

export default HomePage;
