'use client';

import { SiteNavLink } from '@/app/_components/layout/SiteNavLink';
import { Reveal } from '@/app/_components/ui/Reveal';
import type { SiteNavLink as SiteNavLinkData } from '@/utilities/siteNav';

const footerLinkClass =
  'text-sm text-pri transition-colors duration-300 hover:text-brand-gray lg:text-base';

export function Footer({
  items,
  socials = [],
}: {
  items: SiteNavLinkData[];
  socials?: SiteNavLinkData[];
}) {
  if (items.length === 0 && socials.length === 0) return null;

  const year = new Date().getFullYear();

  return (
    <footer className="site-footer bg-black text-pri">
      <div className="site-gutter container border-t border-white/10 py-10 lg:py-14">
        <div className="flex flex-col items-start gap-8 sm:items-end">
          {items.length > 0 ? (
            <nav aria-label="Footer">
              <ul className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end sm:gap-x-10 sm:gap-y-2">
                {items.map((item, index) => (
                  <li key={item.id}>
                    <Reveal
                      immediate
                      delay={0.06 + index * 0.04}
                      variant="fadeIn"
                    >
                      <SiteNavLink item={item} className={footerLinkClass} />
                    </Reveal>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          {socials.length > 0 ? (
            <nav aria-label="Social">
              <ul className="flex flex-wrap gap-x-5 gap-y-2 sm:justify-end">
                {socials.map((item, index) => (
                  <li key={item.id}>
                    <Reveal
                      immediate
                      delay={0.1 + index * 0.04}
                      variant="fadeIn"
                    >
                      <SiteNavLink
                        item={item}
                        className="text-sm text-brand-gray transition-colors duration-300 hover:text-pri lg:text-base"
                      />
                    </Reveal>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          <Reveal immediate delay={0.16} variant="fadeIn">
            <p className="text-xs tracking-wide text-brand-gray/80">
              © {year} SHUSH
            </p>
          </Reveal>
        </div>
      </div>
    </footer>
  );
}
