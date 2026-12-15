'use client';

import { Fade as Hamburger } from 'hamburger-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HiOutlineShoppingBag } from 'react-icons/hi2';
import { useShoppingCart } from 'use-shopping-cart';

import { revealTransition } from '../../../utilities/motion/reveal';
import type { SiteNavLink as SiteNavLinkData } from '../../../utilities/siteNav';
import { Reveal } from '../Reveal';
import { NowPlayingBar } from '../ShowsPlayer/NowPlayingBar';
import { SiteNavLink } from '../SiteNavLink';

const logoSrc = '/SHUSH_logo_SVG.svg';

const panelTransition = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1] as const,
};

export function Header({ items }: { items: SiteNavLinkData[] }) {
  const { cartCount } = useShoppingCart();
  const [isOpen, setOpen] = useState(false);
  const [chromeHeight, setChromeHeight] = useState(0);
  const chromeRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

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

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    const chrome = chromeRef.current;
    if (!chrome) return;

    const update = () => {
      const height = chrome.getBoundingClientRect().height;
      setChromeHeight(height);
      document.documentElement.style.setProperty(
        '--site-header',
        `${height}px`,
      );
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(chrome);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty('--site-header');
    };
  }, []);

  const slide = prefersReducedMotion ? { duration: 0 } : panelTransition;

  return (
    <header className="fixed top-0 z-40 w-full">
      <div
        ref={chromeRef}
        data-open={isOpen ? 'true' : 'false'}
        className="site-header relative z-50"
      >
        <div className="relative flex items-center px-3 py-2">
          <Reveal immediate variant="fadeIn" className="flex-shrink-0">
            <Link href="/" onClick={closeMenu}>
              <Image
                src={logoSrc}
                alt="SHUSH"
                width={2049}
                height={447}
                loading="eager"
                className="h-auto w-20 sm:w-[100px] md:w-[125px]"
                style={{ height: 'auto' }}
              />
            </Link>
          </Reveal>

          <div className="ml-auto flex items-center gap-3 sm:gap-4">
            <Reveal immediate delay={0.06} variant="fadeIn">
              <Link
                href="/cart"
                onClick={closeMenu}
                className="group relative block"
              >
                <HiOutlineShoppingBag className="h-8 w-8 group-hover:opacity-75" />
                {cartCount > 0 && (
                  <div className="bg-black text-pri absolute -left-1 -mt-3 flex h-5 w-5 items-center justify-center rounded-full text-xs group-hover:opacity-75">
                    {cartCount}
                  </div>
                )}
              </Link>
            </Reveal>

            <Reveal immediate delay={0.1} variant="fadeIn" className="-mr-2">
              <Hamburger
                toggled={isOpen}
                toggle={setOpen}
                size={22}
                label={isOpen ? 'Close menu' : 'Open menu'}
              />
            </Reveal>
          </div>
        </div>

        <NowPlayingBar />
      </div>

      <AnimatePresence>
        {isOpen ? (
          <motion.button
            key="menu-backdrop"
            type="button"
            className="fixed inset-0 z-30 bg-black/20"
            aria-label="Close menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              prefersReducedMotion ? { duration: 0 } : revealTransition
            }
            onClick={closeMenu}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen ? (
          <motion.nav
            key="site-menu"
            id="site-menu"
            className="fixed right-0 bottom-0 z-40 flex w-[min(20rem,88vw)] flex-col overflow-y-auto bg-pri"
            style={{ top: chromeHeight }}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={slide}
          >
            <ul className="flex flex-col gap-4 px-8 pt-16 pb-8">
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
