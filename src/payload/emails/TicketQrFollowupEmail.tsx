import * as React from 'react';
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from 'react-email';

import {
  DetailRow,
  type TicketConfirmationLine,
  type TicketConfirmationPass,
  type TicketReceipt,
} from './TicketConfirmationEmail';

const cream = '#fefef6';
const ink = '#111111';
const muted = '#5c5c5c';
const logoSrc = 'https://shush.dance/shush_triple_logo_black.png';

export type TicketQrFollowupEmailProps = {
  firstName: string;
  eventTitle: string;
  eventDate?: string | null;
  eventLocation?: string | null;
  lines: TicketConfirmationLine[];
  receipt: TicketReceipt;
  passes: TicketConfirmationPass[];
  eventFooterHtml?: string;
};

function eventDay(value?: string | null): string | null {
  if (!value) return null;
  const day = value.slice(0, 10);
  const [year, month, date] = day.split('-').map(Number);
  if (!year || !month || !date) return day;
  return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function TicketQrFollowupEmail({
  firstName,
  eventTitle,
  eventDate,
  eventLocation,
  lines,
  receipt,
  passes,
  eventFooterHtml,
}: TicketQrFollowupEmailProps) {
  const when = eventDay(eventDate);
  const ticketCount =
    passes.length || lines.reduce((sum, line) => sum + line.quantity, 0) || 1;
  const many = ticketCount > 1;

  return (
    <Html lang="en">
      <Head />
      <Preview>Your door code for {eventTitle}</Preview>
      <Body
        style={{
          margin: 0,
          backgroundColor: cream,
          fontFamily: 'Georgia, "Times New Roman", serif',
          color: ink,
        }}
      >
        <Container
          style={{
            margin: '0 auto',
            maxWidth: '560px',
            padding: '32px 24px 48px',
          }}
        >
          <Section style={{ textAlign: 'center', marginBottom: '40px' }}>
            <Img
              src={logoSrc}
              alt="SHUSH"
              width="140"
              style={{
                width: '140px',
                maxWidth: '50%',
                height: 'auto',
                margin: '0 auto',
              }}
            />
          </Section>

          <Heading
            as="h1"
            style={{
              margin: '0 auto 32px',
              maxWidth: '400px',
              fontSize: '26px',
              fontWeight: 400,
              lineHeight: 1.3,
              color: ink,
              textAlign: 'center',
            }}
          >
            {eventTitle}
          </Heading>

          <Text
            style={{ margin: '0 0 16px', fontSize: '16px', lineHeight: 1.6 }}
          >
            Dear {firstName || 'friend'},
          </Text>
          <Text
            style={{ margin: '0 0 16px', fontSize: '16px', lineHeight: 1.6 }}
          >
            You already bought {many ? 'tickets' : 'a ticket'} for this event.
            We have since then introduced a ticketing system with QR codes, and{' '}
            {many
              ? 'these are your personal codes (one code per ticket).'
              : 'this is your personal code.'}
          </Text>
          {when || eventLocation ? (
            <Text
              style={{ margin: '0 0 16px', fontSize: '16px', lineHeight: 1.6 }}
            >
              We look forward to welcoming you
              {eventLocation ? (
                <>
                  {' '}
                  at <span style={{ fontWeight: 600 }}>{eventLocation}</span>
                </>
              ) : null}
              {when ? (
                <>
                  {' '}
                  on <span style={{ fontWeight: 600 }}>{when}</span>
                </>
              ) : null}
              .
            </Text>
          ) : null}

          {passes.map((pass) => (
            <Section
              key={pass.cid}
              style={{
                margin: '28px 0 32px',
                padding: '16px',
                textAlign: 'center',
              }}
            >
              <Text
                style={{
                  margin: '0 0 12px',
                  fontSize: '16px',
                  lineHeight: 1.4,
                  color: ink,
                  textAlign: 'center',
                }}
              >
                {pass.holderName} — {pass.tierName}
              </Text>
              <Text style={{ margin: 0, textAlign: 'center' }}>
                <Img
                  src={pass.imageSrc || `cid:${pass.cid}`}
                  alt={`Ticket QR for ${pass.holderName}`}
                  width="260"
                  height="260"
                  style={{
                    display: 'inline-block',
                    width: '260px',
                    height: '260px',
                  }}
                />
              </Text>
              <Text style={{ margin: '14px 0 0', textAlign: 'center' }}>
                <Link
                  href={pass.url}
                  style={{
                    color: ink,
                    fontSize: '15px',
                    textDecoration: 'underline',
                  }}
                >
                  Open this ticket
                </Link>
              </Text>
            </Section>
          ))}

          <Text
            style={{ margin: '4px 0 24px', fontSize: '16px', lineHeight: 1.6 }}
          >
            Thanks for supporting us and what we do.
            <br />
            See you on the dance!
            <br />
            <span
              style={{ display: 'block', height: '6px', lineHeight: '6px' }}
            >
              &nbsp;
            </span>
            - SHUSH
          </Text>

          <Section>
            <Text
              style={{
                margin: '0 0 14px',
                fontSize: '13px',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: muted,
              }}
            >
              Ticket details
            </Text>
            {lines.map((line) => (
              <DetailRow
                key={`${line.name}-${line.total}-${line.detail || ''}`}
                label={line.name}
                value={`${line.quantity} × ${line.total}`}
                detail={line.detail}
              />
            ))}
            <DetailRow label="Subtotal (excl. VAT)" value={receipt.subtotal} />
            <DetailRow label="VAT (included)" value={receipt.vat} />
            <DetailRow label="Total" value={receipt.total} />
            <Hr style={{ borderColor: '#d9d4c4', margin: '8px 0 14px' }} />
            <DetailRow label="Name" value={receipt.customerName} />
            <DetailRow label="Email" value={receipt.email} />
            <DetailRow label="Ticket number" value={receipt.ticketNumber} />
            <DetailRow label="Payment" value={receipt.paymentMethod} />
            <DetailRow label="Transaction" value={receipt.transactionId} />
          </Section>

          {eventFooterHtml ? (
            <div dangerouslySetInnerHTML={{ __html: eventFooterHtml }} />
          ) : null}

          <Hr style={{ borderColor: '#d9d4c4', margin: '8px 0 14px' }} />
          <Text
            style={{
              margin: '0 0 4px',
              fontSize: '14px',
              lineHeight: 1.5,
              color: ink,
            }}
          >
            SHUSH GbR
          </Text>
          <Text
            style={{
              margin: '0',
              fontSize: '13px',
              lineHeight: 1.5,
              color: muted,
            }}
          >
            Badstr. 64
            <br />
            13357 Berlin
          </Text>
          <Link
            href="https://shush.dance"
            style={{
              fontSize: '13px',
              color: ink,
              textDecoration: 'underline',
            }}
          >
            shush.dance
          </Link>
        </Container>
      </Body>
    </Html>
  );
}
