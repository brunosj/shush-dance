import Link from 'next/link';

import type { SiteNavLink as SiteNavLinkData } from '../../utilities/siteNav';

type Props = {
  item: SiteNavLinkData;
  className?: string;
  onClick?: () => void;
};

export function SiteNavLink({ item, className, onClick }: Props) {
  if (item.external) {
    return (
      <a
        href={item.href}
        className={className}
        target={item.newTab ? '_blank' : undefined}
        rel={item.newTab ? 'noopener noreferrer' : undefined}
        onClick={onClick}
      >
        {item.label}
      </a>
    );
  }

  return (
    <Link href={item.href} className={className} onClick={onClick}>
      {item.label}
    </Link>
  );
}
