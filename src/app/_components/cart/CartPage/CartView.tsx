import React from 'react';

import { type CheckoutCurrency, DEFAULT_CURRENCY } from '@/utilities/currency';

import ShippingLocationSelector from '../ShippingLocationSelector';
import CartItemsList from './CartItemsList';
import OrderSummary from './OrderSummary';

interface CartViewProps {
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
}

const CartView: React.FC<CartViewProps> = ({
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
}) => {
  return (
    <>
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
    </>
  );
};

export default CartView;
