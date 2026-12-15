import type { Show } from '../../payload/payload-types';
import { playableShowEmbedUrl } from '../../utilities/showEmbed';
import { cached } from './cached';
import { CACHE_TAGS } from './cacheTags';
import { getLocalPayload } from './localPayload';

async function queryShows(options?: { limit?: number }): Promise<Show[]> {
  const payload = await getLocalPayload();
  const limit = options?.limit;
  const res = await payload.find({
    collection: 'shows',
    depth: 2,
    limit: limit && limit > 0 ? limit : 0,
    pagination: false,
    sort: '-showDate',
    where: {
      _status: {
        equals: 'published',
      },
    },
  });

  const docs = (res.docs ?? []) as Show[];
  return Promise.all(
    docs.map(async (show) => {
      if (show.platform !== 'soundcloud' || !show.embedUrl) return show;
      try {
        const embedUrl = await playableShowEmbedUrl(
          'soundcloud',
          show.embedUrl,
          show.sourceUrl,
        );
        if (embedUrl === show.embedUrl) return show;
        return { ...show, embedUrl };
      } catch (error) {
        payload.logger.error(
          { err: error, showId: show.id },
          'Could not resolve SoundCloud short link',
        );
        return show;
      }
    }),
  );
}

export const fetchShows = async (options?: {
  limit?: number;
  draft?: boolean;
}): Promise<Show[]> => {
  if (options?.draft) {
    return queryShows(options);
  }

  const key = options?.limit
    ? `shows-limit-v2-${options.limit}`
    : 'shows-all-v2';
  return cached(() => queryShows(options), [key], {
    tags: [CACHE_TAGS.site, CACHE_TAGS.shows],
  })();
};
