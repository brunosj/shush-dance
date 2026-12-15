import type { Show } from '../../payload/payload-types';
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

  return (res.docs ?? []) as Show[];
}

export const fetchShows = async (options?: {
  limit?: number;
  draft?: boolean;
}): Promise<Show[]> => {
  if (options?.draft) {
    return queryShows(options);
  }

  const key = options?.limit ? `shows-limit-${options.limit}` : 'shows-all';
  return cached(() => queryShows(options), [key], {
    tags: [CACHE_TAGS.site, CACHE_TAGS.shows],
  })();
};
