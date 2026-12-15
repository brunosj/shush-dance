import '../_css/globals.css';

import type { Viewport } from 'next';
import { Metadata } from 'next';
import localFont from 'next/font/local';
import React from 'react';
import { Toaster } from 'react-hot-toast';

import type { Show } from '../../payload/payload-types';
import { playableShowEmbedUrl } from '../../utilities/showEmbed';
import { fetchNavigation } from '../_api/fetchNavigation';
import { fetchPage } from '../_api/fetchPage';
import { Footer } from '../_components/Footer/footer';
import { Header } from '../_components/Header';
import { siteMetadata } from '../_components/Metadata';
import { ShowPlayerProvider } from '../_components/ShowsPlayer/ShowPlayerProvider';
import { Providers } from '../_providers';
import { InitTheme } from '../_providers/Theme/InitTheme';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

const _EditorialRegular = localFont({
  src: '../_fonts/EditorialNew-Regular.otf',
  display: 'swap',
  variable: '--editorial',
  weight: '1 1000',
});

const RobotoMono = localFont({
  src: '../_fonts/RobotoMono-VariableFont_wght.ttf',
  display: 'swap',
  variable: '--editorial',
  weight: '1 1000',
});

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
  const [navigation, initialShow] = await Promise.all([
    fetchNavigation(),
    loadInitialShow(),
  ]);

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${RobotoMono.className}`}
      style={
        initialShow
          ? ({ ['--nav-player' as string]: '2.75rem' } as React.CSSProperties)
          : undefined
      }
    >
      <head>
        <InitTheme />
      </head>
      <body>
        <Providers>
          <Toaster
            position="top-right"
            toastOptions={{
              success: {
                iconTheme: {
                  primary: '#000000',
                  secondary: '#FEFEF6',
                },
              },
            }}
          />
          <ShowPlayerProvider initialShow={initialShow}>
            <Header items={navigation.header} />
            {children}
            <Footer items={navigation.footer} />
          </ShowPlayerProvider>
        </Providers>
      </body>
    </html>
  );
}
