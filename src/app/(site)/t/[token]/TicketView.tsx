'use client';

import Image from 'next/image';

import { Reveal } from '../../../_components/Reveal';

type TicketViewProps = {
  missing?: boolean;
  eventTitle?: string | null;
  holderName?: string | null;
  tierName?: string | null;
  eventDate?: string | null;
  eventLocation?: string | null;
  qr?: string | null;
  scannedAt?: string | null;
  closed?: boolean;
};

export function TicketView({
  missing,
  eventTitle,
  holderName,
  tierName,
  eventDate,
  eventLocation,
  qr,
  scannedAt,
  closed,
}: TicketViewProps) {
  if (missing) {
    return (
      <Reveal immediate variant="fadeUp">
        <h1>Ticket not found</h1>
      </Reveal>
    );
  }

  return (
    <>
      <Reveal immediate variant="fadeUp">
        <p className="text-xs tracking-[0.08em]">SHUSH</p>
        <h1 className="mt-2 text-2xl">{eventTitle || 'Ticket'}</h1>
        <p className="mt-2">
          {holderName || 'Guest'}
          {tierName ? ` · ${tierName}` : ''}
        </p>
        {eventDate ? <p>{String(eventDate).slice(0, 10)}</p> : null}
        {eventLocation ? <p>{eventLocation}</p> : null}
      </Reveal>

      <Reveal immediate delay={0.1} variant="fadeUp" className="mt-6">
        {qr && !closed ? (
          <div className="bg-white p-4">
            <Image
              src={qr}
              alt="Ticket QR code"
              width={560}
              height={560}
              unoptimized
              className="mx-auto h-auto w-full max-w-[360px]"
            />
          </div>
        ) : (
          <p>This ticket is no longer valid.</p>
        )}
      </Reveal>

      {scannedAt ? (
        <Reveal immediate delay={0.16} variant="fadeIn">
          <p className="mt-4">Checked in.</p>
        </Reveal>
      ) : null}
    </>
  );
}
