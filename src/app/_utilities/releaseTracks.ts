import { shopItemHref } from '@/app/_components/shop/catalog/shopItemPath';

import type { Artist, Audio, Release, Track } from '../../payload/payload-types';

export type ReleaseTrackItem = {
  id: string;
  side: string;
  artistName: string;
  title: string;
  mp3Url: string | null;
  label: string;
  href: string | null;
};

function artistName(artist: Track['artist']): string {
  if (!artist) return '';
  if (typeof artist === 'string') return artist;
  return (artist as Artist).artistName ?? '';
}

function mp3Url(track: Track): string | null {
  const upload = track.audioGroup?.audioUpload;
  if (!upload || typeof upload === 'string') return null;
  return (upload as Audio).url ?? null;
}

function releaseHref(release: Track['release']): string | null {
  if (!release || typeof release === 'string') return null;
  return shopItemHref('release', release as Release);
}

export function toReleaseTrackItem(track: Track): ReleaseTrackItem {
  const side = track.side?.trim() || '';
  const name = artistName(track.artist);
  const title = track.title?.trim() || 'Untitled';
  const head = [side, name].filter(Boolean).join(' ');
  const label = head ? `${head} - ${title}` : title;

  return {
    id: track.id,
    side,
    artistName: name,
    title,
    mp3Url: mp3Url(track),
    label,
    href: releaseHref(track.release),
  };
}

export function releaseIdOf(track: Track): string | null {
  const release = track.release;
  if (!release) return null;
  if (typeof release === 'string') return release;
  return release.id;
}

export function compareReleaseTrackItems(
  a: ReleaseTrackItem,
  b: ReleaseTrackItem,
): number {
  const aHasSide = Boolean(a.side);
  const bHasSide = Boolean(b.side);
  if (aHasSide !== bHasSide) {
    return aHasSide ? -1 : 1;
  }
  if (aHasSide && bHasSide) {
    return a.side.localeCompare(b.side, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  }
  return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
}

export function sortReleaseTrackItems(
  items: ReleaseTrackItem[],
): ReleaseTrackItem[] {
  return [...items].sort(compareReleaseTrackItems);
}
