import {
  resolveMediaResource,
  resolveMediaUrl,
} from '@/app/_utilities/getMediaUrl';
import type { Artist, Media, Show } from '@/payload/payload-types';
import { playbackEmbedUrl } from '@/utilities/showEmbed';

export type ShowListItem = {
  kind: 'show';
  id: string;
  title: string;
  showDate: string;
  subtitle: string;
  artworkUrl: string | null;
  description: Show['description'];
  embedUrl: string;
  platform: 'soundcloud' | 'mixcloud';
};

export type PlayerTrackItem = {
  kind: 'track';
  id: string;
  title: string;
  subtitle: string;
  mp3Url: string;
  href: string;
};

export type PlayerCurrent = ShowListItem | PlayerTrackItem;

function artistLine(show: Show): string {
  const artists = show.artists;
  if (artists?.length) {
    const names = artists
      .map((a) => {
        if (typeof a === 'string') return a;
        return (a as Artist).artistName;
      })
      .filter(Boolean);
    if (names.length) return names.join(', ');
  }
  return show.authorName?.trim() || '';
}

function artworkForShow(show: Show): string | null {
  const artwork = show.artwork;
  if (artwork && typeof artwork !== 'string') {
    const url = resolveMediaResource(artwork as Media, 'card');
    if (url) return url;
    const direct = resolveMediaUrl((artwork as Media).filename);
    if (direct) return direct;
  }
  const thumb = show.thumbnailUrl?.trim();
  return thumb || null;
}

export function toShowListItem(show: Show): ShowListItem | null {
  const storedEmbed = show.embedUrl?.trim();
  const platform = show.platform;
  if (!storedEmbed || (platform !== 'soundcloud' && platform !== 'mixcloud')) {
    return null;
  }

  return {
    kind: 'show',
    id: show.id,
    title: show.title,
    showDate: show.showDate,
    subtitle: artistLine(show),
    artworkUrl: artworkForShow(show),
    description: show.description ?? null,
    embedUrl: playbackEmbedUrl(platform, storedEmbed),
    platform,
  };
}

export function formatShowDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatPlayerTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
