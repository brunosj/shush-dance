import { draftMode } from 'next/headers';

import { getTierSoldCountsForEventIds } from '../../payload/utils/ticketTierCapacity';
import { fetchEvents } from './fetchEvents';
import { fetchMerch } from './fetchMerch';
import { fetchPage } from './fetchPage';
import { fetchReleases } from './fetchReleases';
import { fetchShows } from './fetchShows';
import { fetchSocials } from './fetchSocials';
import { getLocalPayload } from './localPayload';

export type TierSoldByEventId = Record<string, Record<string, number>>;

async function tierSoldForEvents(
  eventIds: string[],
  draft: boolean,
): Promise<TierSoldByEventId> {
  if (eventIds.length === 0) return {};
  if (draft) {
    const payload = await getLocalPayload();
    return getTierSoldCountsForEventIds(payload, eventIds);
  }
  const { cached } = await import('./cached');
  const { CACHE_TAGS } = await import('./cacheTags');
  const key = `tier-sold-${eventIds.slice().sort().join(',')}`;
  return cached(
    async () => {
      const payload = await getLocalPayload();
      return getTierSoldCountsForEventIds(payload, eventIds);
    },
    [key],
    { tags: [CACHE_TAGS.site, CACHE_TAGS.events], revalidate: 60 },
  )();
}

export const fetchPageData = async (slug: string) => {
  const { isEnabled: draft } = await draftMode();
  const draftOpts = draft ? { draft: true } : undefined;

  const basePage = await fetchPage(slug);
  const socials = await fetchSocials(draftOpts);

  switch (slug) {
    case 'home': {
      const events = await fetchEvents({ upcomingOnly: true, ...draftOpts });
      return {
        page: basePage,
        socials,
        events,
        tierSoldByEventId: await tierSoldForEvents(
          events.map((e) => e.id),
          draft,
        ),
      };
    }

    case 'events': {
      const events = await fetchEvents(draftOpts);
      return {
        page: basePage,
        events,
        tierSoldByEventId: await tierSoldForEvents(
          events.map((e) => e.id),
          draft,
        ),
      };
    }

    case 'shop': {
      // Prefer a CMS page with slug `shop`; fall back to legacy `merch` copy.
      const page = basePage ?? (await fetchPage('merch'));
      const [merchItems, releases] = await Promise.all([
        fetchMerch(draftOpts),
        fetchReleases(draftOpts),
      ]);
      return { page, merchItems, releases };
    }

    case 'releases':
      return {
        page: basePage,
        releases: await fetchReleases(draftOpts),
      };

    case 'merch':
      return {
        page: basePage,
        merchItems: await fetchMerch(draftOpts),
      };

    case 'shows':
      return {
        page: basePage,
        shows: await fetchShows(draftOpts),
      };

    default:
      return { page: basePage, socials };
  }
};
