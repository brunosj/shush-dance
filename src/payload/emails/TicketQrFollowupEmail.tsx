import * as React from 'react';
import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from 'react-email';

import type {
  TicketConfirmationLine,
  TicketConfirmationPass,
  TicketReceipt,
} from './TicketConfirmationEmail';

const cream = '#fefef6';
const ink = '#111111';
const muted = '#5c5c5c';
const logoSrc = 'https://shush.dance/shush_triple_logo_black.png';
const letterFont = 'Georgia, "Times New Roman", serif';

const telegramUrl = 'https://t.me/shush_dance';
const newsletterUrl =
  'https://f897bc55.sibforms.com/serve/MUIFAEoWl0qn4J9sTuWxpKK6zLJvzFVAuVgknAPMs6QuJ3nHnkwOIi9oQxP8nSxS2Xq0fA5rKs4JPgN_LbLTvxp-zNEQW92DWZzG3RPU8Hn-sWzb8XIZdQ5nbHhsQBFF2fTSEZzIU_w-0XN1Vr2_YrN1Pt5GnOn1m4jetssanQhPV32EdtWKBtaCwnLv1Oc8Kn162q2gcrLDQ3oX';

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

function paragraph(children: React.ReactNode) {
  return (
    <Text
      style={{
        margin: '0 0 16px',
        fontFamily: letterFont,
        fontSize: '16px',
        lineHeight: 1.6,
        color: ink,
      }}
    >
      {children}
    </Text>
  );
}

function heading(label: string) {
  return (
    <Text
      style={{
        margin: '28px 0 12px',
        fontFamily: letterFont,
        fontSize: '13px',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: muted,
      }}
    >
      {label}
    </Text>
  );
}

export function TicketQrFollowupEmail({
  lines,
  passes,
  eventFooterHtml,
}: TicketQrFollowupEmailProps) {
  const ticketCount =
    passes.length || lines.reduce((sum, line) => sum + line.quantity, 0) || 1;
  const many = ticketCount > 1;

  return (
    <Html lang="en">
      <Head />
      <Preview>
        Friday at 90mil — Kahil El&apos;Zabar &amp; Isaiah Collier, and your
        door code
      </Preview>
      <Body
        style={{
          margin: 0,
          backgroundColor: cream,
          fontFamily: letterFont,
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

          {paragraph('Dear music lover,')}
          {paragraph(
            "Thank you for joining us this Friday night in Berlin. We're incredibly excited to be hosting Kahil El'Zabar in Berlin again, this time for a very special duo concert alongside fellow Chicagoan Isaiah Collier. In this mail you will find essential information regarding our event, and your door code.",
          )}

          {paragraph(
            <>
              You already bought {many ? 'tickets' : 'a ticket'} for this event.
              We have since then introduced a ticketing system with QR codes,
              and{' '}
              {many
                ? 'these are your personal codes (one code per ticket).'
                : 'this is your personal code.'}
            </>,
          )}

          {heading('Your ticket')}
          {passes.map((pass) => (
            <Section
              key={pass.cid}
              style={{
                margin: '8px 0 28px',
                textAlign: 'center',
              }}
            >
              <Text
                style={{
                  margin: '0 0 12px',
                  fontFamily: letterFont,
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
                    fontFamily: letterFont,
                    fontSize: '15px',
                    textDecoration: 'underline',
                  }}
                >
                  Open this ticket
                </Link>
              </Text>
            </Section>
          ))}

          {heading('Venue information')}
          <Text
            style={{
              margin: '0 0 16px',
              fontFamily: letterFont,
              fontSize: '16px',
              lineHeight: 1.5,
              fontWeight: 700,
              color: ink,
            }}
          >
            90mil
            <br />
            An der Michaelbrücke 1
            <br />
            10179 Berlin
          </Text>
          {paragraph(
            'To reach the venue, you have to go through a large metal gate. Please be considerate and cautious of noise when entering and leaving.',
          )}
          {paragraph(
            '90mil is a non-profit, DIY, community-led space and runs with a membership-based model. Everyone who is not a member already can purchase a yearly membership of 5€ on the door (this of course means you can visit other events at the space).',
          )}
          {paragraph(
            'There will be merch available on the night (card and cash payments), including shirts and posters. Please be aware that the bar is cash only.',
          )}

          {heading('Timetable')}
          <Text
            style={{
              margin: '0 0 16px',
              fontFamily: letterFont,
              fontSize: '16px',
              lineHeight: 1.5,
              color: ink,
            }}
          >
            <strong>7pm</strong>
            <br />
            Doors
            <br />
            <br />
            <strong>8pm</strong>
            <br />
            Dudù Kouate + Julia Biłat Duo
            <br />
            <br />
            <strong>9.30pm</strong>
            <br />
            Kahil El&apos;Zabar &amp; Isaiah Collier
          </Text>

          {paragraph(
            <>
              If you&apos;ve got any other questions regarding our event,
              don&apos;t hesitate to reach out. We host a wide range of events
              centered around soulful music of many genres, including club
              nights, concerts and listening sessions, in Berlin and elsewhere.
              If you would like to keep up with future events, you can follow
              our{' '}
              <Link
                href={telegramUrl}
                style={{ color: ink, textDecoration: 'underline' }}
              >
                Telegram channel
              </Link>{' '}
              or{' '}
              <Link
                href={newsletterUrl}
                style={{ color: ink, textDecoration: 'underline' }}
              >
                subscribe to our newsletter
              </Link>
              .
            </>,
          )}

          {paragraph(
            <>
              See you on Friday,
              <br />
              SHUSH Crew
            </>,
          )}

          {eventFooterHtml ? (
            <div dangerouslySetInnerHTML={{ __html: eventFooterHtml }} />
          ) : null}
        </Container>
      </Body>
    </Html>
  );
}
