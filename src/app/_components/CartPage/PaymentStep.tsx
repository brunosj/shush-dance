import React from 'react';

import type { CheckoutStep } from '../../../utilities/checkoutSteps';
import {
  type CheckoutCurrency,
  DEFAULT_CURRENCY,
} from '../../../utilities/currency';
import type { OrderTotalsBreakdown } from '../../../utilities/tax';
import { CustomerData, useCheckout } from '../../_providers/CheckoutProvider';
import { type ShippingRegion } from '../../_types/shipping';
import { Reveal } from '../Reveal';
import StepIndicator from '../StepIndicator';
import OrderSummary from './OrderSummary';
import PaymentErrorBoundary from './PaymentErrorBoundary';
import PaymentSection from './PaymentSection';
import ReviewOrderItems from './ReviewOrderItems';
import ShippingAddressDisplay from './ShippingAddressDisplay';

interface PaymentStepProps {
  currentStep: CheckoutStep;
  completedSteps: CheckoutStep[];
  onStepNavigation: (step: CheckoutStep) => void;
  customerData: CustomerData | null;
  cartDetails: any;
  subtotalExclVAT: number;
  shippingCost: number;
  totalVAT: number;
  ticketVatCents?: number;
  merchVatCents?: number;
  finalTotal: number;
  regionLabel: string;
  selectedRegion: string;
  shippingRegion: ShippingRegion;
  isTicketOnlyCart?: boolean;
  hasTickets?: boolean;
  paymentRefreshKey?: number;
  orderTotals: OrderTotalsBreakdown;
  currency?: CheckoutCurrency;
  includeTicketDetailsStep?: boolean;
}

const PaymentStep: React.FC<PaymentStepProps> = ({
  currentStep,
  completedSteps,
  onStepNavigation,
  customerData,
  cartDetails,
  subtotalExclVAT,
  shippingCost,
  totalVAT,
  ticketVatCents = 0,
  merchVatCents = 0,
  finalTotal,
  regionLabel,
  selectedRegion,
  shippingRegion,
  isTicketOnlyCart = false,
  hasTickets = false,
  paymentRefreshKey = 0,
  orderTotals,
  currency = DEFAULT_CURRENCY,
  includeTicketDetailsStep = false,
}) => {
  const { ticketBuyerAnswers } = useCheckout();

  return (
    <Reveal
      immediate
      variant="fadeUp"
      className="cart-pad mx-2 mb-12 max-w-3xl md:mx-auto"
    >
      <StepIndicator
        currentStep={currentStep}
        onStepClick={onStepNavigation}
        completedSteps={completedSteps}
        includeTicketDetails={includeTicketDetailsStep}
      />
      <div className="mb-6">
        <h2 className="mb-2 font-bold">Review & Pay</h2>
        <p className="text-gray-600">
          Review your order details and complete payment.
        </p>
      </div>

      <div className="mb-6">
        <ReviewOrderItems
          cartDetails={cartDetails}
          currency={currency}
          ticketBuyerAnswers={ticketBuyerAnswers}
        />
      </div>

      <div
        className={`grid gap-6 mb-8 ${
          isTicketOnlyCart ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
        }`}
      >
        <OrderSummary
          subtotalExclVAT={subtotalExclVAT}
          shippingCost={shippingCost}
          totalVAT={totalVAT}
          ticketVatCents={ticketVatCents}
          merchVatCents={merchVatCents}
          finalTotal={finalTotal}
          regionLabel={regionLabel}
          selectedRegion={selectedRegion}
          title={'Order Summary'}
          isTicketOnlyCart={isTicketOnlyCart}
          hasTickets={hasTickets}
          currency={currency}
        />

        {!isTicketOnlyCart && (
          <ShippingAddressDisplay
            customerData={customerData}
            onEditCustomerInfo={() => onStepNavigation('customer-info')}
          />
        )}
      </div>

      <PaymentErrorBoundary onRetry={() => window.location.reload()}>
        <PaymentSection
          key={paymentRefreshKey}
          customerData={customerData}
          orderTotals={orderTotals}
          shippingRegion={shippingRegion}
        />
      </PaymentErrorBoundary>
    </Reveal>
  );
};

export default PaymentStep;
