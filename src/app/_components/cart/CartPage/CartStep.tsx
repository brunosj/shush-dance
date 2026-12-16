'use client';

import React, { createContext, useContext } from 'react';

import { Reveal } from '@/app/_components/ui/Reveal';

export const CartEmbedContext = createContext(false);

/** Full-page step body fades in (no y). Shell + breadcrumbs stay outside this. */
export function CartStep({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const embedded = useContext(CartEmbedContext);

  if (embedded) {
    return <div className={className || undefined}>{children}</div>;
  }

  return (
    <Reveal immediate variant="fadeIn" className={className || undefined}>
      {children}
    </Reveal>
  );
}
