'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useShoppingCart } from 'use-shopping-cart';

import CartPage from '@/app/_components/cart/CartPage';
import { SiteNavLink } from '@/app/_components/layout/SiteNavLink';
import { NowPlayingBar } from '@/app/_components/shows/ShowsPlayer/NowPlayingBar';
import { useShowPlayer } from '@/app/_components/shows/ShowsPlayer/ShowPlayerProvider';
import type { PlayerCurrent } from '@/app/_components/shows/ShowsPlayer/showDisplay';
import { Reveal } from '@/app/_components/ui/Reveal';
import { revealTransition } from '@/utilities/motion/reveal';
import type { SiteNavLink as SiteNavLinkData } from '@/utilities/siteNav';

const logoSrc = '/SHUSH_logo_SVG.svg';

type Panel = 'menu' | 'cart';

const panelTransition = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1] as const,
};

function playerItemKey(current: PlayerCurrent): string {
  return `${current.kind}:${current.id}`;
}

export function Header({ items }: { items: SiteNavLinkData[] }) {
  const { cartCount } = useShoppingCart();
  const { current, playing } = useShowPlayer();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [hidden, setHidden] = useState(false);
  const shownForPlayer = useRef<string | null>(null);
  const [chromeHeight, setChromeHeight] = useState(0);
  const chromeRef = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  const closePanel = () => setPanel(null);

  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && panel) {
        setPanel(null);
      }
    };

    window.addEventListener('keydown', handleEscKey);

    return () => {
      window.removeEventListener('keydown', handleEscKey);
    };
  }, [panel]);

  useEffect(() => {
    if (!panel) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [panel]);

  useEffect(() => {
    if (!current) return;
    const playerKey = playerItemKey(current);
    const isNewItem =
      shownForPlayer.current !== null &&
      shownForPlayer.current !== playerKey;
    if (playing || isNewItem) {
      lastScrollY.current = window.scrollY;
      setHidden(false);
    }
    shownForPlayer.current = playerKey;
  }, [current, playing]);

  useEffect(() => {
    if (panel) {
      setHidden(false);
      return;
    }

    lastScrollY.current = window.scrollY;

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY.current;

      if (y < 16) {
        setHidden(false);
      } else if (delta > 6) {
        setHidden(true);
      } else if (delta < -6) {
        setHidden(false);
      }

      lastScrollY.current = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [panel]);

  useLayoutEffect(() => {
    const chrome = chromeRef.current;
    if (!chrome) return;

    const update = () => {
      const height = chrome.offsetHeight;
      if (height <= 0) return;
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
  const chromeEase = [0.25, 0.1, 0.25, 1] as const;
  const hideTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.35, ease: chromeEase };

  const chromeButton = 'btn-quiet text-sm uppercase tracking-wide';

  return (
    <header
      className={`fixed top-0 z-40 w-full ${hidden ? 'pointer-events-none' : ''}`}
    >
      <motion.div
        ref={chromeRef}
        initial={false}
        animate={hidden ? { y: '-120%', opacity: 0 } : { y: 0, opacity: 1 }}
        transition={hideTransition}
        data-open={panel ? 'true' : 'false'}
        data-folded={hidden ? 'true' : 'false'}
        className="site-header relative z-50"
        style={{ pointerEvents: hidden ? 'none' : 'auto' }}
      >
        <div className="site-gutter container relative flex items-center py-2">
          <Reveal immediate variant="fadeIn" className="flex-shrink-0">
            <Link href="/" onClick={closePanel}>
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

          <div className="ml-auto flex items-center gap-5 sm:gap-8">
            <Reveal immediate delay={0.06} variant="fadeIn">
              <button
                type="button"
                className={panel === 'cart' ? 'chrome-dismiss' : chromeButton}
                onClick={() =>
                  setPanel((current) => (current === 'cart' ? null : 'cart'))
                }
                aria-expanded={panel === 'cart'}
                aria-controls="site-panel"
              >
                {panel === 'cart' ? 'Close' : 'Cart'}
                {panel !== 'cart' && cartCount > 0 ? (
                  <span className="tabular-nums"> ({cartCount})</span>
                ) : null}
              </button>
            </Reveal>

            <Reveal immediate delay={0.1} variant="fadeIn">
              <button
                type="button"
                className={panel === 'menu' ? 'chrome-dismiss' : chromeButton}
                onClick={() =>
                  setPanel((current) => (current === 'menu' ? null : 'menu'))
                }
                aria-expanded={panel === 'menu'}
                aria-controls="site-panel"
              >
                {panel === 'menu' ? 'Close' : 'Menu'}
              </button>
            </Reveal>
          </div>
        </div>

        <NowPlayingBar />
      </motion.div>

      <AnimatePresence>
        {panel ? (
          <motion.button
            key="menu-backdrop"
            type="button"
            className="fixed inset-0 z-30 bg-black/20"
            aria-label="Close panel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              prefersReducedMotion ? { duration: 0 } : revealTransition
            }
            onClick={closePanel}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {panel ? (
          <motion.div
            key="site-panel"
            id="site-panel"
            className="fixed right-0 bottom-0 z-40 flex w-full flex-col bg-pri sm:w-[min(40rem,92vw)]"
            style={{ top: chromeHeight }}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={slide}
          >
            {panel === 'menu' ? (
              <nav
                className="@container h-full overflow-y-auto"
                aria-label="Site"
              >
                <div className="flex min-h-full flex-col justify-center px-8 py-16 sm:px-14">
                  <ul className="mx-auto flex w-fit flex-col gap-5 text-left sm:gap-7">
                    {items
                      .filter((item) => item.href !== '/cart')
                      .map((item) => (
                        <li key={item.id}>
                          <SiteNavLink
                            item={item}
                            className="textHover font-display text-[clamp(2.25rem,11cqi,4.75rem)] leading-[1.05]"
                            onClick={closePanel}
                          />
                        </li>
                      ))}
                  </ul>
                </div>
              </nav>
            ) : (
              <div className="site-panel-cart flex h-full min-h-0 flex-col overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
                <CartPage embedded />
              </div>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
