export type SiteNavLink = {
  id: string;
  label: string;
  href: string;
  newTab: boolean;
  external: boolean;
};

/** Previous site menu. Seeded into the Navigation global once. */
export const defaultHeaderLinks: SiteNavLink[] = [
  { id: 'home', label: 'Home', href: '/', newTab: false, external: false },
  {
    id: 'events',
    label: 'Events',
    href: '/events',
    newTab: false,
    external: false,
  },
  {
    id: 'releases',
    label: 'Releases',
    href: '/releases',
    newTab: false,
    external: false,
  },
  {
    id: 'shows',
    label: 'Shows',
    href: '/shows',
    newTab: false,
    external: false,
  },
  {
    id: 'merch',
    label: 'Merch',
    href: '/merch',
    newTab: false,
    external: false,
  },
];

export const defaultFooterLinks: SiteNavLink[] = [
  {
    id: 'imprint',
    label: 'Imprint/Privacy Policy',
    href: '/imprint',
    newTab: false,
    external: false,
  },
];

export function navLinkDefaults(
  items: SiteNavLink[],
): { id: string; link: { type: 'custom'; url: string; label: string } }[] {
  return items.map((item) => ({
    id: item.id,
    link: {
      type: 'custom',
      url: item.href,
      label: item.label,
    },
  }));
}
