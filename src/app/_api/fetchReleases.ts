import { shopItemHref } from '@/app/_components/shop/catalog/shopItemPath';

import type { Release, Track } from '../../payload/payload-types';
import {
  releaseIdOf,
  type ReleaseTrackItem,
  sortReleaseTrackItems,
  toReleaseTrackItem,
} from '../_utilities/releaseTracks';
import { cached } from './cached';
import { CACHE_TAGS } from './cacheTags';
import { getLocalPayload } from './localPayload';

export type ReleaseWithTracks = Release & {
  tracks: ReleaseTrackItem[];
};

function trackItemForRelease(
  track: Track,
  releaseById: Map<string, Release>,
): ReleaseTrackItem | null {
  const releaseId = releaseIdOf(track);
  if (!releaseId) return null;

  const item = toReleaseTrackItem(track);
  if (item.href) return item;

  const release = releaseById.get(releaseId);
  if (!release) return item;

  return { ...item, href: shopItemHref('release', release) };
}

async function tracksForReleases(
  releases: Release[],
): Promise<Map<string, ReleaseTrackItem[]>> {
  const byRelease = new Map<string, ReleaseTrackItem[]>();
  if (releases.length === 0) return byRelease;

  const releaseById = new Map(releases.map((release) => [release.id, release]));
  const releaseIds = [...releaseById.keys()];

  const payload = await getLocalPayload();
  const tracksRes = await payload.find({
    collection: 'tracks',
    depth: 2,
    limit: 0,
    pagination: false,
    sort: 'side',
    where: {
      release: {
        in: releaseIds,
      },
    },
  });

  for (const track of (tracksRes.docs ?? []) as Track[]) {
    const releaseId = releaseIdOf(track);
    if (!releaseId) continue;
    const item = trackItemForRelease(track, releaseById);
    if (!item) continue;
    const list = byRelease.get(releaseId) ?? [];
    list.push(item);
    byRelease.set(releaseId, list);
  }

  for (const [releaseId, list] of byRelease) {
    byRelease.set(releaseId, sortReleaseTrackItems(list));
  }

  return byRelease;
}

async function queryReleases(options?: {
  limit?: number;
}): Promise<ReleaseWithTracks[]> {
  const payload = await getLocalPayload();
  const limit = options?.limit;
  const releasesRes = await payload.find({
    collection: 'releases',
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

  const releases = (releasesRes.docs ?? []) as Release[];
  const tracksByRelease = await tracksForReleases(releases);

  return releases.map((release) => ({
    ...release,
    tracks: tracksByRelease.get(release.id) ?? [],
  }));
}

export const fetchReleases = async (options?: {
  limit?: number;
  draft?: boolean;
}): Promise<ReleaseWithTracks[]> => {
  if (options?.draft) {
    return queryReleases(options);
  }

  const key = options?.limit
    ? `releases-limit-${options.limit}`
    : 'releases-all';
  return cached(() => queryReleases(options), [key], {
    tags: [CACHE_TAGS.site, CACHE_TAGS.releases],
  })();
};

async function queryReleaseBySlug(
  slugOrId: string,
  draft?: boolean,
): Promise<ReleaseWithTracks | null> {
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
    collection: 'releases',
    depth: 1,
    limit: 1,
    pagination: false,
    where,
  });

  const release = res.docs?.[0] as Release | undefined;
  if (!release) return null;

  const tracksByRelease = await tracksForReleases([release]);
  return {
    ...release,
    tracks: tracksByRelease.get(release.id) ?? [],
  };
}

export const fetchReleaseBySlug = async (
  slugOrId: string,
  options?: { draft?: boolean },
): Promise<ReleaseWithTracks | null> => {
  if (options?.draft) {
    return queryReleaseBySlug(slugOrId, true);
  }

  return cached(
    () => queryReleaseBySlug(slugOrId, false),
    ['release', slugOrId],
    {
      tags: [CACHE_TAGS.site, CACHE_TAGS.releases],
    },
  )();
};
