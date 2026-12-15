import type { Navigation } from '../../payload/payload-types';
import {
  resolveCmsLink,
  shouldUseNativeAnchor,
} from '../../utilities/resolveRichTextHref';
import { type SiteNavLink } from '../../utilities/siteNav';
import { cached } from './cached';
import { CACHE_TAGS } from './cacheTags';
import { getLocalPayload } from './localPayload';

function resolveNavItems(
  items: Navigation['header'] | Navigation['footer'],
): SiteNavLink[] {
  return (items ?? []).flatMap((item, index) => {
    const link = resolveCmsLink(item.link);
    if (!link.href || !link.label) return [];
    return [
      {
        id: item.id || `${link.href}-${index}`,
        label: link.label,
        href: link.href,
        newTab: link.newTab,
        external: shouldUseNativeAnchor(link.href, link.newTab),
      },
    ];
  });
}

async function queryNavigation(): Promise<{
  header: SiteNavLink[];
  footer: SiteNavLink[];
}> {
  const payload = await getLocalPayload();
  const doc = (await payload.findGlobal({
    slug: 'navigation',
    depth: 1,
  })) as Navigation;

  return {
    header: resolveNavItems(doc.header),
    footer: resolveNavItems(doc.footer),
  };
}

export const fetchNavigation = async (): Promise<{
  header: SiteNavLink[];
  footer: SiteNavLink[];
}> => {
  try {
    return await cached(queryNavigation, ['navigation'], {
      tags: [CACHE_TAGS.site, CACHE_TAGS.navigation],
    })();
  } catch (error) {
    console.error('Failed to load navigation global', error);
    return { header: [], footer: [] };
  }
};
