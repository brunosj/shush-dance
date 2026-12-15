import type { Payload } from 'payload';

import {
  defaultFooterLinks,
  defaultHeaderLinks,
  type SiteNavLink,
} from '../../utilities/siteNav';

type SeedLink = {
  link:
    | {
        type: 'reference';
        reference: { relationTo: 'pages'; value: string };
        label: string;
      }
    | {
        type: 'custom';
        url: string;
        label: string;
      };
};

function slugForHref(href: string): string {
  if (href === '/') return 'home';
  return href.replace(/^\//, '').split('/')[0] ?? '';
}

function toSeedLink(
  item: SiteNavLink,
  pageIdBySlug: Map<string, string>,
): SeedLink {
  const pageId = pageIdBySlug.get(slugForHref(item.href));
  if (pageId) {
    return {
      link: {
        type: 'reference',
        reference: { relationTo: 'pages', value: pageId },
        label: item.label,
      },
    };
  }

  return {
    link: {
      type: 'custom',
      url: item.href,
      label: item.label,
    },
  };
}

let seededThisProcess = false;

/** Write the previous header and footer links once, when the global has no document yet. */
export async function seedNavigation(payload: Payload): Promise<boolean> {
  if (seededThisProcess) return true;

  const existing = await payload.db.findGlobal({ slug: 'navigation' });
  if (existing) return false;

  const slugs = [...defaultHeaderLinks, ...defaultFooterLinks].map((item) =>
    slugForHref(item.href),
  );
  const pages = await payload.find({
    collection: 'pages',
    depth: 0,
    limit: slugs.length,
    overrideAccess: true,
    where: {
      and: [{ slug: { in: slugs } }, { _status: { equals: 'published' } }],
    },
  });

  const pageIdBySlug = new Map<string, string>();
  for (const page of pages.docs) {
    if (page.slug) pageIdBySlug.set(page.slug, String(page.id));
  }

  await payload.updateGlobal({
    slug: 'navigation',
    context: { disableRevalidate: true },
    data: {
      header: defaultHeaderLinks.map((item) => toSeedLink(item, pageIdBySlug)),
      footer: defaultFooterLinks.map((item) => toSeedLink(item, pageIdBySlug)),
    },
  });

  seededThisProcess = true;
  payload.logger.info('Seeded header and footer navigation');
  return true;
}
