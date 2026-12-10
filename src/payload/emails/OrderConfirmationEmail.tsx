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
} from './TicketConfirmationEmail';

const cream = '#fefef6';
const ink = '#111111';
const muted = '#5c5c5c';
const logoSrc = 'https://shush.dance/shush_triple_logo_black.png';

export type OrderAddress = {
  name: string;
  street?: string;
  postalCode?: string;
  city?: string;
  country?: string;
  phone?: string;
};

export type OrderConfirmationEmailProps = {
  firstName: string;
  /** True when at least one item is posted. Digital-only orders skip the ship note. */
  ships: boolean;
  lines: TicketConfirmationLine[];
  subtotal: string;
  shipping: string;
  vat: string;
  total: string;
  orderNumber: string;
  email: string;
  paymentMethod: string;
  transactionId: string;
  shippingAddress?: OrderAddress | null;
  billingAddress?: OrderAddress | null;
};

function addressLines(address: OrderAddress): string[] {
  const cityLine = [address.postalCode, address.city].filter(Boolean).join(' ');
  return [
    address.name,
    address.street,
    cityLine,
    address.country,
    address.phone,
  ].filter((line): line is string => Boolean(line && line.trim()));
}

function AddressValue({ address }: { address: OrderAddress }) {
  const lines = addressLines(address);
  return (
    <>
      {lines.map((line, index) => (
        <React.Fragment key={`${line}-${index}`}>
          {index > 0 ? <br /> : null}
          {line}
        </React.Fragment>
      ))}
    </>
  );
}

export function OrderConfirmationEmail({
  firstName,
  ships,
  lines,
  subtotal,
  shipping,
  vat,
  total,
  orderNumber,
  email,
  paymentMethod,
  transactionId,
  shippingAddress,
  billingAddress,
}: OrderConfirmationEmailProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>Your order {orderNumber}</Preview>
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
            Your order
          </Heading>

          <Text
            style={{ margin: '0 0 16px', fontSize: '16px', lineHeight: 1.6 }}
          >
            Dear {firstName || 'friend'},
          </Text>
          <Text
            style={{ margin: '0 0 16px', fontSize: '16px', lineHeight: 1.6 }}
          >
            Thank you for your purchase.
          </Text>
          <Text
            style={{ margin: '0 0 16px', fontSize: '16px', lineHeight: 1.6 }}
          >
            {ships
              ? "We'll send it to the address below and email you when it ships."
              : 'This order is digital. There is nothing to ship.'}
          </Text>

          <Text
            style={{ margin: '4px 0 24px', fontSize: '16px', lineHeight: 1.6 }}
          >
            Thanks for supporting us and what we do.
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
              Order details
            </Text>
            {lines.map((line) => (
              <DetailRow
                key={`${line.name}-${line.total}-${line.detail || ''}`}
                label={
                  line.detail ? `${line.name} (${line.detail})` : line.name
                }
                value={`${line.quantity} × ${line.total}`}
              />
            ))}
            <DetailRow label="Subtotal (excl. VAT)" value={subtotal} />
            <DetailRow label="Shipping" value={shipping} />
            <DetailRow label="VAT (included)" value={vat} />
            <DetailRow label="Total" value={total} />
            <Hr style={{ borderColor: '#d9d4c4', margin: '8px 0 14px' }} />
            {shippingAddress ? (
              <DetailRow
                label="Shipping"
                value={<AddressValue address={shippingAddress} />}
              />
            ) : null}
            {billingAddress ? (
              <DetailRow
                label="Billing"
                value={<AddressValue address={billingAddress} />}
              />
            ) : null}
            <DetailRow label="Email" value={email} />
            <DetailRow label="Order number" value={orderNumber} />
            <DetailRow label="Payment" value={paymentMethod} />
            <DetailRow label="Transaction" value={transactionId} />
          </Section>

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
