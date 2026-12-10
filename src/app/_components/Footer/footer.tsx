'use client';

import Link from 'next/link';

import { footerItems } from '../Menu';
import { Reveal } from '../Reveal';

export function Footer() {
  return (
    <footer className="filter-bottom fixed bottom-0 z-30 w-full py-2">
      <nav className="m flex px-3">
        <div className="ml-auto">
          <ul className="flex items-center space-x-12">
            {footerItems.map((item, index) => (
              <li key={item.href}>
                <Reveal immediate delay={0.12 + index * 0.04} variant="fadeIn">
                  <Link
                    href={item.href}
                    className="textHover text-xs lg:text-sm"
                  >
                    {item.label}
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </footer>
  );
}
