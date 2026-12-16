import type { Merch } from '../../payload/payload-types';
import { cached } from './cached';
import { CACHE_TAGS } from './cacheTags';
import { getLocalPayload } from './localPayload';

async function queryMerch(options?: { limit?: number }): Promise<Merch[]> {
  const payload = await getLocalPayload();
  const limit = options?.limit;
  const merchRes = await payload.find({
    collection: 'merch',
    depth: 1,
    limit: limit && limit > 0 ? limit : 0,
    pagination: false,
    sort: '-releaseDate',
    where: {
      _status: {
        equals: 'published',
      },
    },
  });

  return (merchRes.docs ?? []) as Merch[];
}

export const fetchMerch = async (options?: {
  limit?: number;
  draft?: boolean;
}): Promise<Merch[]> => {
  if (options?.draft) {
    return queryMerch(options);
  }

  const key = options?.limit ? `merch-limit-${options.limit}` : 'merch-all';
  return cached(() => queryMerch(options), [key], {
    tags: [CACHE_TAGS.site, CACHE_TAGS.merch],
  })();
};

async function queryMerchBySlug(
  slugOrId: string,
  draft?: boolean,
): Promise<Merch | null> {
  const payload = await getLocalPayload();
  const identity = {
    or: [{ slug: { equals: slugOrId } }, { id: { equals: slugOrId } }],
  };
  const where = draft
    ? identity
    : {
        and: [{ _status: { equals: 'published' } }, identity],
      };

  const res = await payload.find({
    collection: 'merch',
    depth: 1,
    limit: 1,
    pagination: false,
    where,
  });

  const doc = res.docs?.[0];
  return doc ? (doc as Merch) : null;
}

export const fetchMerchBySlug = async (
  slugOrId: string,
  options?: { draft?: boolean },
): Promise<Merch | null> => {
  if (options?.draft) {
    return queryMerchBySlug(slugOrId, true);
  }

  return cached(() => queryMerchBySlug(slugOrId, false), ['merch', slugOrId], {
    tags: [CACHE_TAGS.site, CACHE_TAGS.merch],
  })();
};
