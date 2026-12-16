import '../_css/globals.css';

import type { Viewport } from 'next';
import { Metadata } from 'next';
import React from 'react';
import { Toaster } from 'react-hot-toast';

import { Footer } from '@/app/_components/layout/Footer';
import { Header } from '@/app/_components/layout/Header';
import { siteMetadata } from '@/app/_components/layout/Metadata';
import { ShowPlayerProvider } from '@/app/_components/shows/ShowsPlayer/ShowPlayerProvider';

import type { Show } from '../../payload/payload-types';
import { resolveFontPairing } from '../../utilities/fontPairing';
import {
  resolveCmsLink,
  shouldUseNativeAnchor,
} from '../../utilities/resolveRichTextHref';
import { playableShowEmbedUrl } from '../../utilities/showEmbed';
import type { SiteNavLink } from '../../utilities/siteNav';
import { fetchNavigation } from '../_api/fetchNavigation';
import { fetchPage } from '../_api/fetchPage';
import { fetchSocials } from '../_api/fetchSocials';
import { siteFontVariables } from '../_fonts/siteFonts';
import { Providers } from '../_providers';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  ...siteMetadata,
};

async function loadInitialShow(): Promise<Show | null> {
  const home = await fetchPage('home');
  const featured = home?.featuredShow;
  if (!featured || typeof featured === 'string') return null;
  if (featured._status && featured._status !== 'published') return null;
  if (featured.platform !== 'soundcloud' || !featured.embedUrl) {
    return featured;
  }

  try {
    const embedUrl = await playableShowEmbedUrl(
      'soundcloud',
      featured.embedUrl,
      featured.sourceUrl,
    );
    return embedUrl === featured.embedUrl
      ? featured
      : { ...featured, embedUrl };
  } catch {
    return featured;
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [navigation, initialShow, socials] = await Promise.all([
    fetchNavigation(),
    loadInitialShow(),
    fetchSocials().catch((error) => {
      console.error('Failed to load socials global', error);
      return null;
    }),
  ]);
  const socialLinks: SiteNavLink[] = (socials?.items ?? []).flatMap(
    (item, index) => {
      const link = resolveCmsLink(item.link);
      if (!link.href || !link.label) return [];
      return [
        {
          id: item.id || `${link.href}-${index}`,
          label: link.label,
          href: link.href,
          newTab: link.newTab,
          external: shouldUseNativeAnchor(link.href, link.newTab),
        },
      ];
    },
  );
  const fonts = resolveFontPairing();

  return (
    <html
      lang="en"
      className={siteFontVariables}
      data-font-body={fonts.body}
      data-font-display={fonts.display}
      style={
        initialShow
          ? ({ ['--nav-player' as string]: '2.75rem' } as React.CSSProperties)
          : undefined
      }
    >
      <body>
        <a href="#site-main" className="skip-link">
          Skip to content
        </a>
        <Providers>
          <Toaster
            position="top-right"
            containerStyle={{
              top: 'calc(var(--site-header, 5.5rem) + 0.75rem)',
              right: 'var(--site-gutter)',
              left: 'var(--site-gutter)',
            }}
            toastOptions={{
              style: {
                background: 'var(--color-pri)',
                color: '#000',
                border: '1px solid #000',
                borderRadius: 0,
                boxShadow: 'none',
                padding: '0.75rem 1rem',
                fontSize: '0.875rem',
                lineHeight: 1.35,
                maxWidth: 'min(22rem, 100%)',
              },
              success: {
                icon: (
                  <span aria-hidden="true" className="site-toast-mark">
                    ✓
                  </span>
                ),
              },
              error: {
                icon: (
                  <span aria-hidden="true" className="site-toast-mark">
                    ×
                  </span>
                ),
              },
            }}
          />
          <ShowPlayerProvider initialShow={initialShow}>
            <div className="site-shell">
              <Header items={navigation.header} />
              <div className="site-shell-main">{children}</div>
              <Footer items={navigation.footer} socials={socialLinks} />
            </div>
          </ShowPlayerProvider>
        </Providers>
      </body>
    </html>
  );
}
