import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import type { Event } from '../../../../payload/payload-types';
import { findGuestTicketByAccessCode } from '../../../../payload/utils/guestTicketLink';
import { getLocalPayload } from '../../../_api/localPayload';
import { GuestTicketClient } from './GuestTicketClient';

export async function generateMetadata({
  params: _params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  return {
    title: 'Guest ticket',
    robots: { index: false, follow: false },
  };
}

export default async function GuestTicketPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const payload = await getLocalPayload();
  const match = await findGuestTicketByAccessCode(payload, code);
  if (!match) notFound();

  const event = await payload.findByID({
    collection: 'events',
    id: match.event.id,
    depth: 2,
    overrideAccess: true,
  });

  return (
    <GuestTicketClient
      event={event as Event}
      tier={match.tier}
      accessCode={code.trim()}
    />
  );
}
