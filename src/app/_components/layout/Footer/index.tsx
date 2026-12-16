'use client';

import type { SiteNavLink as SiteNavLinkData } from '../../../utilities/siteNav';
import { Reveal } from '../Reveal';
import { SiteNavLink } from '../SiteNavLink';

export function Footer({ items }: { items: SiteNavLinkData[] }) {
  return (
    <footer className="fixed bottom-0 z-30 w-full py-2">
      <nav className="site-gutter container m flex">
        <div className="ml-auto">
          <ul className="flex items-center space-x-12">
            {items.map((item, index) => (
              <li key={item.id}>
                <Reveal immediate delay={0.12 + index * 0.04} variant="fadeIn">
                  <SiteNavLink
                    item={item}
                    className="textHover text-xs lg:text-sm"
                  />
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </footer>
  );
}
