import * as React from 'react';
import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from 'react-email';

const cream = '#fefef6';
const ink = '#111111';
const muted = '#5c5c5c';
const logoSrc = 'https://shush.dance/shush_triple_logo_black.png';
const letterFont = 'Georgia, "Times New Roman", serif';

export type TicketConfirmationLine = {
  name: string;
  quantity: number;
  total: string;
  detail?: string;
};

export type TicketReceipt = {
  ticketNumber: string;
  customerName: string;
  email: string;
  subtotal: string;
  vat: string;
  total: string;
  paymentMethod: string;
  transactionId: string;
};

export type TicketConfirmationPass = {
  cid: string;
  holderName: string;
  tierName: string;
  url: string;
  /** Set only for the react-email preview. Sent mail uses the cid attachment. */
  imageSrc?: string;
};

export type TicketConfirmationEmailProps = {
  firstName: string;
  eventTitle: string;
  eventDate?: string | null;
  eventLocation?: string | null;
  lines: TicketConfirmationLine[];
  receipt: TicketReceipt;
  passes: TicketConfirmationPass[];
  eventFooterHtml?: string;
};

export function DetailRow({
  label,
  value,
  detail,
}: {
  label: string;
  value: React.ReactNode;
  detail?: string;
}) {
  return (
    <Row style={{ marginBottom: '8px' }}>
      <Column style={{ width: '42%', verticalAlign: 'top' }}>
        <Text
          style={{
            margin: 0,
            fontFamily: letterFont,
            fontSize: '13px',
            lineHeight: 1.4,
            color: muted,
          }}
        >
          {label}
        </Text>
        {detail ? (
          <Text
            style={{
              margin: '2px 0 0',
              fontFamily: letterFont,
              fontSize: '13px',
              lineHeight: 1.4,
              color: muted,
            }}
          >
            {detail}
          </Text>
        ) : null}
      </Column>
      <Column style={{ verticalAlign: 'top' }}>
        <Text
          style={{
            margin: 0,
            fontFamily: letterFont,
            fontSize: '14px',
            lineHeight: 1.4,
            color: ink,
          }}
        >
          {value}
        </Text>
      </Column>
    </Row>
  );
}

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

export function TicketConfirmationEmail({
  firstName,
  eventTitle,
  eventDate,
  eventLocation,
  lines,
  receipt,
  passes,
  eventFooterHtml,
}: TicketConfirmationEmailProps) {
  const when = eventDay(eventDate);
  const preview = passes.length
    ? `Your ticket for ${eventTitle}`
    : `Your purchase for ${eventTitle}`;
  const notes = passes.length
    ? []
    : ['Your name will be added to a list at the door'];

  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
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

          {notes.map((note) => (
            <Text
              key={note}
              style={{ margin: '0 0 8px', fontSize: '16px', lineHeight: 1.6 }}
            >
              • {note}
            </Text>
          ))}

          {passes.length > 0 ? (
            <>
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
            </>
          ) : null}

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
