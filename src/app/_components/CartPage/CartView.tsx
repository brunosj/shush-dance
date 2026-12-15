import React from 'react';

import type { CheckoutStep } from '../../../utilities/checkoutSteps';
import {
  type CheckoutCurrency,
  DEFAULT_CURRENCY,
} from '../../../utilities/currency';
import { Reveal } from '../Reveal';
import ShippingLocationSelector from '../ShippingLocationSelector';
import StepIndicator from '../StepIndicator';
import CartItemsList from './CartItemsList';
import OrderSummary from './OrderSummary';

interface CartViewProps {
  currentStep: CheckoutStep;
  completedSteps: CheckoutStep[];
  onStepNavigation: (step: CheckoutStep) => void;
  cartDetails: any;
  incrementItem: (id: string) => void;
  decrementItem: (id: string) => void;
  removeItem: (id: string) => void;
  subtotalExclVAT: number;
  shippingCost: number;
  totalVAT: number;
  ticketVatCents?: number;
  merchVatCents?: number;
  finalTotal: number;
  regionLabel: string;
  selectedRegion: string;
  onProceedToCheckout: () => void;
  isTicketOnlyCart?: boolean;
  hasTickets?: boolean;
  currency?: CheckoutCurrency;
  includeTicketDetailsStep?: boolean;
}

const CartView: React.FC<CartViewProps> = ({
  currentStep,
  completedSteps,
  onStepNavigation,
  cartDetails,
  incrementItem,
  decrementItem,
  removeItem,
  subtotalExclVAT,
  shippingCost,
  totalVAT,
  ticketVatCents = 0,
  merchVatCents = 0,
  finalTotal,
  regionLabel,
  selectedRegion,
  onProceedToCheckout,
  isTicketOnlyCart = false,
  hasTickets = false,
  currency = DEFAULT_CURRENCY,
  includeTicketDetailsStep = false,
}) => {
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

      <CartItemsList
        cartDetails={cartDetails}
        incrementItem={incrementItem}
        decrementItem={decrementItem}
        removeItem={removeItem}
        currency={currency}
      />

      {!isTicketOnlyCart && (
        <div className="mt-6 mb-6">
          <ShippingLocationSelector />
        </div>
      )}

      <OrderSummary
        subtotalExclVAT={subtotalExclVAT}
        shippingCost={shippingCost}
        totalVAT={totalVAT}
        ticketVatCents={ticketVatCents}
        merchVatCents={merchVatCents}
        finalTotal={finalTotal}
        regionLabel={regionLabel}
        selectedRegion={selectedRegion}
        onProceedToCheckout={onProceedToCheckout}
        showProceedButton={true}
        isTicketOnlyCart={isTicketOnlyCart}
        hasTickets={hasTickets}
        currency={currency}
      />
    </Reveal>
  );
};

export default CartView;
