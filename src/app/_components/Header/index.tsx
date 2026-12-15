'use client';

import { Fade as Hamburger } from 'hamburger-react';
import { AnimatePresence, motion } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { HiOutlineShoppingBag } from 'react-icons/hi2';
import { useShoppingCart } from 'use-shopping-cart';

import type { SiteNavLink as SiteNavLinkData } from '../../../utilities/siteNav';
import { Reveal } from '../Reveal';
import { SiteNavLink } from '../SiteNavLink';

const logoSrc = '/shush_triple_logo_black.png';

export function Header({ items }: { items: SiteNavLinkData[] }) {
  const { cartCount } = useShoppingCart();
  const [isOpen, setOpen] = useState(false);

  const closeMenu = () => setOpen(false);

  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscKey);

    return () => {
      window.removeEventListener('keydown', handleEscKey);
    };
  }, [isOpen]);

  return (
    <header className="filter-top fixed top-0 z-30 w-full">
      {isOpen ? (
        <div className="fixed inset-0 z-20" onClick={closeMenu} aria-hidden />
      ) : null}
      <div className="relative z-40 flex items-center px-3 py-2">
        <Reveal immediate variant="fadeIn" className="flex-shrink-0">
          <Link href="/" onClick={closeMenu}>
            <Image
              src={logoSrc}
              alt="SHUSH"
              width={589}
              height={135}
              loading="eager"
              className="h-auto w-20 sm:w-[100px] md:w-[125px]"
              style={{ height: 'auto' }}
            />
          </Link>
        </Reveal>

        <Reveal
          immediate
          delay={0.06}
          variant="fadeIn"
          className="pointer-events-auto absolute left-1/2 z-50 -translate-x-1/2 transform"
        >
          <Hamburger
            toggled={isOpen}
            toggle={setOpen}
            size={25}
            label={isOpen ? 'Close menu' : 'Open menu'}
          />
        </Reveal>

        <Reveal
          immediate
          delay={0.1}
          variant="fadeIn"
          className="group relative z-40 ml-auto"
        >
          <Link href="/cart" onClick={closeMenu}>
            <HiOutlineShoppingBag className="h-8 w-8 group-hover:opacity-75" />
            {cartCount > 0 && (
              <div className="bg-black text-pri absolute -left-1 -mt-3 flex h-5 w-5 items-center justify-center rounded-full text-xs group-hover:opacity-75">
                {cartCount}
              </div>
            )}
          </Link>
        </Reveal>
      </div>

      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.nav
            key="site-menu"
            id="site-menu"
            className="absolute top-0 left-0 z-30 w-full overflow-hidden bg-[var(--filter-fill)]"
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <ul className="flex flex-col items-center space-y-2 pt-12 pb-4 lg:space-y-4 lg:pt-16 lg:pb-6">
              {items.map((item) => (
                <li key={item.id}>
                  <SiteNavLink
                    item={item}
                    className="textHover text-sm lg:text-base"
                    onClick={closeMenu}
                  />
                </li>
              ))}
            </ul>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
