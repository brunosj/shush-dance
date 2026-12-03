import { OrderConfirmationEmail } from './OrderConfirmationEmail';

export default function OrderConfirmationPreview() {
  return (
    <OrderConfirmationEmail
      firstName="Bruno"
      ships
      lines={[
        { name: 'SHUSH 003 vinyl', quantity: 1, total: '€18.00' },
        {
          name: 'Logo tee',
          quantity: 1,
          total: '€25.00',
          detail: 'Black, M',
        },
      ]}
      subtotal="€40.19"
      shipping="€4.50"
      vat="€2.81"
      total="€47.50"
      orderNumber="SHUSH-ORDER-preview"
      email="bruno@example.com"
      paymentMethod="stripe"
      transactionId="pi_preview"
      shippingAddress={{
        name: 'Bruno SJ',
        street: 'Badstr. 64',
        postalCode: '13357',
        city: 'Berlin',
        country: 'Germany',
        phone: '+49 170 0000000',
      }}
      billingAddress={{
        name: 'Bruno SJ',
        street: 'Skalitzer Str. 100',
        postalCode: '10997',
        city: 'Berlin',
        country: 'Germany',
      }}
    />
  );
}
