import React from 'react';

import { CustomerData } from '@/app/_providers/CheckoutProvider';
import { type ShippingRegion } from '@/app/_types/shipping';
import type { OrderTotalsBreakdown } from '@/utilities/tax';

import StripeCheckoutButton from '../StripeCheckoutButton';

interface PaymentSectionProps {
  customerData: CustomerData | null;
  orderTotals: OrderTotalsBreakdown;
  shippingRegion: ShippingRegion;
}

const PaymentSection: React.FC<PaymentSectionProps> = ({
  customerData,
  orderTotals,
  shippingRegion,
}) => {
  return (
    <div className="commerce-panel">
      <h4 className="font-semibold mb-4">Payment Information</h4>
      <p className="commerce-muted mb-6">
        Complete your payment securely with Stripe. PayPal users can select
        PayPal as a payment method within Stripe.
      </p>

      <StripeCheckoutButton
        customerData={customerData}
        orderTotals={orderTotals}
        shippingRegion={shippingRegion}
      />
    </div>
  );
};

export default PaymentSection;
