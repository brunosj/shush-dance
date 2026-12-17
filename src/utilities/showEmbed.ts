export type ShowPlatform = 'soundcloud' | 'mixcloud';

type OEmbedResult = {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
  html?: string;
};

const SOUNDCLOUD_HOSTS = new Set([
  'soundcloud.com',
  'www.soundcloud.com',
  'm.soundcloud.com',
  'on.soundcloud.com',
]);

const MIXCLOUD_HOSTS = new Set([
  'mixcloud.com',
  'www.mixcloud.com',
  'm.mixcloud.com',
]);

export function parseShowSourceUrl(
  raw: string,
): { platform: ShowPlatform; canonicalUrl: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return null;
  }

  const host = url.hostname.toLowerCase();

  if (SOUNDCLOUD_HOSTS.has(host)) {
    return { platform: 'soundcloud', canonicalUrl: url.toString() };
  }
  if (MIXCLOUD_HOSTS.has(host)) {
    return { platform: 'mixcloud', canonicalUrl: url.toString() };
  }

  return null;
}

export function buildEmbedUrl(
  platform: ShowPlatform,
  canonicalUrl: string,
): string {
  if (platform === 'soundcloud') {
    const params = new URLSearchParams({
      url: canonicalUrl,
      auto_play: 'false',
      hide_related: 'true',
      show_comments: 'false',
      show_user: 'true',
      show_reposts: 'false',
      show_teaser: 'false',
      visual: 'false',
    });
    return `https://w.soundcloud.com/player/?${params.toString()}`;
  }

  const pathMatch = new URL(canonicalUrl).pathname;
  const feed = pathMatch.endsWith('/') ? pathMatch : `${pathMatch}/`;
  const params = new URLSearchParams({
    feed,
    hide_cover: '1',
    hide_artwork: '0',
    light: '1',
    autoplay: '0',
  });
  return `https://player-widget.mixcloud.com/?${params.toString()}`;
}

/** Rewrite a saved widget URL so the iframe starts playback on load (show switches). */
export function embedUrlWithAutoplay(
  embedUrl: string,
  platform: ShowPlatform,
  autoPlay: boolean,
): string {
  if (!autoPlay) return embedUrl;
  try {
    const url = new URL(embedUrl);
    if (platform === 'soundcloud') {
      url.searchParams.set('auto_play', 'true');
    } else {
      url.searchParams.set('autoplay', '1');
    }
    return url.toString();
  } catch {
    return embedUrl;
  }
}

/** Stored embeds may still point at the old www.mixcloud.com widget URL. */
/** Rewrites a saved short-link embed so an existing show plays without a re-save. */
export async function playableShowEmbedUrl(
  platform: ShowPlatform,
  embedUrl: string,
  sourceUrl: string | null | undefined,
): Promise<string> {
  if (platform === 'mixcloud') return playbackEmbedUrl(platform, embedUrl);
  if (!embedUsesSoundCloudShortLink(embedUrl)) return embedUrl;

  const pageUrl = sourceUrl?.trim() || soundCloudResourceUrl(embedUrl);
  if (!pageUrl) return embedUrl;

  const resolved = await resolveShowFromSourceUrl(pageUrl);
  return resolved.embedUrl;
}

export function playbackEmbedUrl(
  platform: ShowPlatform,
  embedUrl: string,
): string {
  if (platform !== 'mixcloud') return embedUrl;
  try {
    const url = new URL(embedUrl);
    if (url.hostname === 'player-widget.mixcloud.com') return embedUrl;
    if (!url.searchParams.get('feed')) return embedUrl;
    return `https://player-widget.mixcloud.com/?${url.searchParams.toString()}`;
  } catch {
    return embedUrl;
  }
}

function iframeSrcFromHtml(html: string | undefined): string | null {
  if (!html) return null;
  const match = html.match(/\ssrc=["']([^"']+)["']/i);
  return match?.[1] ?? null;
}

/** Widget `url` must be an api.soundcloud.com resource. Short links 404. */
function soundCloudResourceUrl(playerOrPageUrl: string): string | null {
  try {
    const url = new URL(playerOrPageUrl);
    const inner = url.searchParams.get('url');
    const target = inner ? new URL(inner) : url;
    if (target.hostname === 'api.soundcloud.com') return target.toString();
    if (
      target.hostname === 'soundcloud.com' ||
      target.hostname === 'www.soundcloud.com' ||
      target.hostname === 'm.soundcloud.com'
    ) {
      return target.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function embedUsesSoundCloudShortLink(value: string): boolean {
  try {
    const url = new URL(value);
    const inner = url.searchParams.get('url');
    const target = inner ? new URL(inner) : url;
    return target.hostname === 'on.soundcloud.com';
  } catch {
    return value.includes('on.soundcloud.com');
  }
}

async function fetchOEmbed(
  platform: ShowPlatform,
  url: string,
): Promise<OEmbedResult> {
  const oembedBase =
    platform === 'soundcloud'
      ? 'https://soundcloud.com/oembed'
      : 'https://app.mixcloud.com/oembed/';
  const oembedUrl = `${oembedBase}?format=json&url=${encodeURIComponent(url)}`;

  const res = await fetch(oembedUrl, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'shush.dance/1.0 (+https://shush.dance)',
    },
  });
  if (!res.ok) {
    throw new Error(`oEmbed failed (${res.status})`);
  }
  return (await res.json()) as OEmbedResult;
}

export type ResolvedShowEmbed = {
  platform: ShowPlatform;
  canonicalUrl: string;
  embedUrl: string;
  thumbnailUrl?: string;
  authorName?: string;
  oembedTitle?: string;
};

export async function resolveShowFromSourceUrl(
  sourceUrl: string,
): Promise<ResolvedShowEmbed> {
  const parsed = parseShowSourceUrl(sourceUrl);
  if (!parsed) {
    throw new Error(
      'URL must be a SoundCloud or Mixcloud link (soundcloud.com or mixcloud.com).',
    );
  }

  const oembed = await fetchOEmbed(parsed.platform, parsed.canonicalUrl);
  let playbackTarget = parsed.canonicalUrl;
  if (parsed.platform === 'soundcloud') {
    const fromEmbed = soundCloudResourceUrl(
      iframeSrcFromHtml(oembed.html) ?? '',
    );
    if (fromEmbed) {
      playbackTarget = fromEmbed;
    } else if (embedUsesSoundCloudShortLink(parsed.canonicalUrl)) {
      throw new Error(
        'SoundCloud could not resolve this short link. Paste the full soundcloud.com URL.',
      );
    }
  }
  const embedUrl = buildEmbedUrl(parsed.platform, playbackTarget);

  return {
    platform: parsed.platform,
    canonicalUrl: parsed.canonicalUrl,
    embedUrl,
    thumbnailUrl: oembed.thumbnail_url,
    authorName: oembed.author_name,
    oembedTitle: oembed.title,
  };
}
