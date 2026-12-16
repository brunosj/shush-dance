'use client';

import { useEffect } from 'react';

import Button from '@/app/_components/ui/Button';
import { Reveal } from '@/app/_components/ui/Reveal';

const NotFoundPage = () => {
  useEffect(() => {
    console.info('[SHUSH] Page not found', {
      code: 404,
      path: window.location.pathname,
      timestamp: new Date().toISOString(),
    });
  }, []);

  return (
    <article className="container layout site-gutter flex min-h-[60vh] flex-col items-center justify-center text-center">
      <Reveal immediate variant="fadeUp">
        <p className="catalog-meta">Error 404</p>
      </Reveal>
      <Reveal immediate delay={0.06} variant="fadeUp">
        <h1 className="font-display mt-6 text-4xl lg:text-6xl">
          Page not found
        </h1>
      </Reveal>
      <Reveal immediate delay={0.1} variant="fadeUp">
        <p className="commerce-muted mt-6 max-w-md">
          This page doesn&apos;t exist or may have moved. Check the URL, or head
          back to the homepage.
        </p>
      </Reveal>
      <Reveal
        immediate
        delay={0.14}
        variant="fadeUp"
        className="mt-10 flex flex-wrap items-center justify-center gap-4"
      >
        <Button href="/" label="Return to Home" />
        <Button href="/events" label="View Events" textStyles="text-sm" />
      </Reveal>
    </article>
  );
};

export default NotFoundPage;
