import type { GlobalConfig } from 'payload';

import {
  defaultFooterLinks,
  defaultHeaderLinks,
  navLinkDefaults,
} from '../../utilities/siteNav';
import link from '../fields/link';
import { revalidateNavigation } from '../hooks/revalidateContent';

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Header & footer',
  admin: {
    group: 'Content',
    description:
      'Links in the site menu and the footer. The logo and cart stay fixed.',
  },
  hooks: {
    afterChange: [revalidateNavigation],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'header',
      label: 'Header menu',
      type: 'array',
      defaultValue: navLinkDefaults(defaultHeaderLinks),
      admin: {
        description:
          'Menu order follows this list. Use a custom URL for site routes such as /events, or an internal link for a CMS page.',
        initCollapsed: false,
      },
      fields: [
        link({
          appearances: false,
        }),
      ],
    },
    {
      name: 'footer',
      label: 'Footer links',
      type: 'array',
      defaultValue: navLinkDefaults(defaultFooterLinks),
      admin: {
        description: 'Shown at the bottom right.',
        initCollapsed: false,
      },
      fields: [
        link({
          appearances: false,
        }),
      ],
    },
  ],
};
