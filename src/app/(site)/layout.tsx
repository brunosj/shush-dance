import '../_css/globals.css';

import type { Viewport } from 'next';
import { Metadata } from 'next';
import localFont from 'next/font/local';
import React from 'react';
import { Toaster } from 'react-hot-toast';

import { fetchNavigation } from '../_api/fetchNavigation';
import { Footer } from '../_components/Footer/footer';
import { Header } from '../_components/Header';
import { siteMetadata } from '../_components/Metadata';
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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const navigation = await fetchNavigation();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${RobotoMono.className}`}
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
          <Header items={navigation.header} />
          {children}
          <Footer items={navigation.footer} />
        </Providers>
      </body>
    </html>
  );
}
