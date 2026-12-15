import React from 'react';

import {
  Event,
  Media,
  Merch,
  Page,
  Release,
  Social,
} from '../../../payload/payload-types';
import { resolveCmsLink } from '../../../utilities/resolveRichTextHref';
import { resolveMediaResource } from '../../_utilities/getMediaUrl';
import RenderBlocks from '../Blocks';
import Button from '../Button';
import { CMSImage } from '../CMSImage';
import EventListing from '../EventListing';
import ProductCard from '../ProductCard';
import { Reveal } from '../Reveal';
import { RichText } from '../RichText';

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
    <div className="space-y-6">
      <Reveal delay={headingDelay} variant="fadeUp">
        <h2>{events.length > 1 ? 'Upcoming Events' : 'Upcoming Event'}</h2>
      </Reveal>
      <div className="divide-y border-brand-gray">
        {events.map((event, index) => (
          <Reveal
            key={event.id}
            className="py-4 lg:py-8 [&:first-child]:pt-0 [&:last-child]:pb-0"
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
      style={{
        height: `${height}vh`,
        marginTop: 'var(--site-header, 0px)',
      }}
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
  bordered = true,
}: {
  product: Release | Merch;
  type: 'release' | 'merch';
  title?: string;
  delay?: number;
  bordered?: boolean;
}) {
  return (
    <Reveal
      className={`space-y-6 ${bordered ? 'border-b border-brand-gray pb-6 lg:pb-12' : ''}`}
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

  return (
    <article className="relative overflow-hidden">
      {heroMedia ? (
        <HomeHero media={heroMedia} height={heroHeightVh(page.heroHeight)} />
      ) : null}
      <div
        className={
          heroMedia
            ? 'relative mx-2 mt-6 mb-24 flex-grow-0 lg:mx-24 lg:mt-12 lg:mb-32 lg:flex lg:gap-32'
            : 'relative mx-2 my-24 flex-grow-0 lg:mx-24 lg:my-32 lg:flex lg:gap-32'
        }
      >
        <aside
          className={
            heroMedia ? 'text-left text-lg lg:w-1/4' : 'text-left text-lg'
          }
        >
          <div
            className={
              heroMedia
                ? 'lg:sticky lg:top-[var(--site-header,0px)]'
                : 'transform lg:fixed lg:top-1/2 lg:w-1/4 lg:-translate-y-1/2'
            }
          >
            <Reveal immediate variant="fadeUp">
              <RichText content={page.content} />
            </Reveal>

            <Reveal immediate delay={0.1} variant="fadeIn">
              <RenderBlocks blocks={page.layout} />
            </Reveal>

            {socials && socials.items.length > 0 && (
              <nav className="mt-6 lowercase lg:mt-12">
                <ul className="space-y-1">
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
                            textStyles="text-xs"
                          />
                        </Reveal>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            )}
          </div>
        </aside>

        <div className="mt-12 ml-auto w-full space-y-6 lg:mt-0 lg:w-2/3 lg:space-y-12">
          {page.showEventsFirst ? (
            <>
              {upcomingEvents && upcomingEvents.length > 0 && (
                <div className="border-b border-brand-gray pb-6 lg:pb-12">
                  <EventsBlock
                    events={upcomingEvents}
                    imageHover={false}
                    tierSoldByEventId={tierSoldByEventId}
                  />
                </div>
              )}

              {featuredRelease && (
                <FeaturedProductBlock
                  product={featuredRelease}
                  type="release"
                  delay={0.08}
                />
              )}

              {featuredMerch && (
                <FeaturedProductBlock
                  product={featuredMerch}
                  type="merch"
                  delay={0.12}
                  bordered={false}
                />
              )}
            </>
          ) : (
            <>
              {featuredRelease && (
                <FeaturedProductBlock
                  product={featuredRelease}
                  type="release"
                  title="Announcing!"
                />
              )}

              {featuredMerch && (
                <FeaturedProductBlock
                  product={featuredMerch}
                  type="merch"
                  title="Latest Merch"
                  delay={0.08}
                />
              )}

              {upcomingEvents && upcomingEvents.length > 0 && (
                <EventsBlock
                  events={upcomingEvents}
                  headingDelay={0.1}
                  tierSoldByEventId={tierSoldByEventId}
                />
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
};

export default HomePage;
