'use client';

import SiteErrorPage from '@/app/_components/layout/SiteErrorPage';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <SiteErrorPage error={error} reset={reset} />;
}
