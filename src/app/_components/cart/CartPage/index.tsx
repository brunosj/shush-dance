'use client';

import React, { useEffect, useState } from 'react';
import { useShoppingCart } from 'use-shopping-cart';

import { CustomerData, useCheckout } from '@/app/_providers/CheckoutProvider';
import { useShipping } from '@/app/_providers/ShippingProvider';
import {
  calculateCartShipping,
  type ShippingRegion,
} from '@/app/_types/shipping';
import { cartNeedsTicketDetails } from '@/utilities/checkoutCart';
import type { CheckoutStep } from '@/utilities/checkoutSteps';
import { DEFAULT_CURRENCY, getCartCurrency } from '@/utilities/currency';
import {
  calculateOrderTotalsFromCartItems,
  DEFAULT_TICKET_VAT_RATE,
  type OrderTotalsBreakdown,
} from '@/utilities/tax';

import StepIndicator from '../StepIndicator';
import { CartEmbedContext, CartStep } from './CartStep';
import CartView from './CartView';
import CustomerInfoStep from './CustomerInfoStep';
import EmptyCartState from './EmptyCartState';
import LoadingSpinner from './LoadingSpinner';
import PaymentStep from './PaymentStep';
import TicketDetailsStep from './TicketDetailsStep';

function getCartTaxInputs(cartDetails: Record<string, any> | null) {
  if (!cartDetails) return [];

  return Object.values(cartDetails).map((item: any) => {
    const metadata = item?.product_data?.metadata || {};
    const isTicket = metadata.type === 'ticket';

    return {
      type: metadata.type || 'merch',
      grossCents: item.price || 0,
      quantity: item.quantity || 1,
      vatRate: isTicket
        ? typeof metadata.vatRate === 'number'
          ? metadata.vatRate
          : DEFAULT_TICKET_VAT_RATE
        : undefined,
    };
  });
}

const CartPage = ({
  embedded = false,
}: {
  embedded?: boolean;
  data?: unknown;
}) => {
  const { cartDetails, cartCount, incrementItem, decrementItem, removeItem } =
    useShoppingCart();

  const { selectedRegion, getRegionLabel } = useShipping();
  const {
    customerData,
    setCustomerData,
    hasCustomerData,
    syncTicketBuyerAnswersForCart,
    areTicketBuyerAnswersCompleteForCart,
    buyerQuestionDefsByLine,
    hydrateBuyerQuestionsForCart,
    isHydratingBuyerQuestions,
  } = useCheckout();
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('cart');
  const [isProcessing] = useState(false);
  const [paymentProcessing] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [paymentRefreshKey, setPaymentRefreshKey] = useState(0);

  const includeTicketDetailsStep = cartNeedsTicketDetails(
    cartDetails as Record<string, any> | null,
    buyerQuestionDefsByLine,
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoad(false);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    syncTicketBuyerAnswersForCart(
      cartDetails as Record<string, any> | null | undefined,
    );
  }, [cartDetails, syncTicketBuyerAnswersForCart]);

  useEffect(() => {
    void hydrateBuyerQuestionsForCart(
      cartDetails as Record<string, any> | null | undefined,
    );
  }, [cartDetails, hydrateBuyerQuestionsForCart]);

  useEffect(() => {
    if (checkoutStep !== 'payment') return;
    if (isHydratingBuyerQuestions) return;
    if (
      includeTicketDetailsStep &&
      !areTicketBuyerAnswersCompleteForCart(
        cartDetails as Record<string, any> | null,
      )
    ) {
      setCheckoutStep('ticket-details');
    }
  }, [
    checkoutStep,
    includeTicketDetailsStep,
    isHydratingBuyerQuestions,
    cartDetails,
    areTicketBuyerAnswersCompleteForCart,
  ]);

  const getCompletedSteps = (): CheckoutStep[] => {
    const completed: CheckoutStep[] = ['cart'];

    if (hasCustomerData()) {
      completed.push('customer-info');
    }

    if (
      includeTicketDetailsStep &&
      areTicketBuyerAnswersCompleteForCart(
        cartDetails as Record<string, any> | null,
      )
    ) {
      completed.push('ticket-details');
    }

    return completed;
  };

  const handleStepNavigation = (targetStep: CheckoutStep) => {
    const completedSteps = getCompletedSteps();

    if (
      targetStep === 'cart' ||
      completedSteps.includes(targetStep) ||
      targetStep === checkoutStep
    ) {
      if (targetStep === 'payment' && targetStep !== checkoutStep) {
        setPaymentRefreshKey((prev) => prev + 1);
      }
      setCheckoutStep(targetStep);
    }
  };

  const getCartShippingData = () => {
    if (!cartDetails) return [];

    return Object.values(cartDetails).map((item: any) => {
      const productData = item?.product_data as any;
      const metadata = productData?.metadata || {};

      const shippingPrices = metadata.shippingPrices
        ? JSON.parse(metadata.shippingPrices)
        : {
            germany: 5.5,
            germanyAdditional: 2.5,
            eu: 10.0,
            euAdditional: 5.0,
            restOfWorld: 15.0,
            restOfWorldAdditional: 8.0,
          };

      return {
        shippingPrices,
        quantity: item?.quantity || 1,
        isDigital: metadata.isDigital === 'true' || metadata.type === 'ticket',
        type: metadata.type || 'merch',
        itemType: metadata.itemType || 'other',
      };
    });
  };

  const isTicketOnlyCart = () => {
    if (!cartDetails) return false;

    return Object.values(cartDetails).every((item: any) => {
      const metadata = item?.product_data?.metadata || {};
      return metadata.type === 'ticket';
    });
  };

  const hasTickets = () => {
    if (!cartDetails) return false;
    return Object.values(cartDetails).some((item: any) => {
      const metadata = item?.product_data?.metadata || {};
      return metadata.type === 'ticket';
    });
  };

  const shippingCostEuros = calculateCartShipping(
    getCartShippingData(),
    selectedRegion as ShippingRegion,
  );
  const shippingCost = Math.round(shippingCostEuros * 100);

  const orderTotals: OrderTotalsBreakdown = calculateOrderTotalsFromCartItems(
    getCartTaxInputs(cartDetails),
    shippingCostEuros,
    selectedRegion as ShippingRegion,
  );

  const subtotalExclVAT = Math.round(orderTotals.subtotal * 100);
  const totalVAT = Math.round(orderTotals.vat * 100);
  const finalTotal = Math.round(orderTotals.total * 100);
  const ticketVatCents = Math.round(orderTotals.ticketVat * 100);
  const merchVatCents = Math.round(
    (orderTotals.merchVat + orderTotals.shippingVat) * 100,
  );
  const checkoutCurrency = getCartCurrency(cartDetails) || DEFAULT_CURRENCY;

  const goToPayment = () => {
    setPaymentRefreshKey((prev) => prev + 1);
    setCheckoutStep('payment');
  };

  const handleCustomerDataSubmit = (data: CustomerData) => {
    setCustomerData(data);
    if (includeTicketDetailsStep) {
      setCheckoutStep('ticket-details');
    } else {
      goToPayment();
    }
  };

  const handleTicketDetailsSubmit = () => {
    if (
      !areTicketBuyerAnswersCompleteForCart(
        cartDetails as Record<string, any> | null,
      )
    ) {
      return;
    }
    goToPayment();
  };

  const handleProceedToCheckout = () => {
    setCheckoutStep('customer-info');
  };

  let body: React.ReactNode;

  if (!embedded && isInitialLoad) {
    body = <LoadingSpinner message="Loading your cart..." />;
  } else if (paymentProcessing) {
    body = <LoadingSpinner message="Processing your payment..." />;
  } else if (!cartDetails || cartCount === 0) {
    body = <EmptyCartState />;
  } else {
    let stepBody: React.ReactNode;

    if (checkoutStep === 'customer-info') {
      stepBody = (
        <CustomerInfoStep
          onSubmit={handleCustomerDataSubmit}
          isProcessing={isProcessing}
          customerData={customerData}
          isTicketOnlyCart={isTicketOnlyCart()}
          includeTicketDetailsStep={includeTicketDetailsStep}
        />
      );
    } else if (checkoutStep === 'ticket-details') {
      stepBody = (
        <TicketDetailsStep
          cartDetails={cartDetails}
          onSubmit={handleTicketDetailsSubmit}
          isProcessing={isProcessing}
        />
      );
    } else if (checkoutStep === 'payment') {
      stepBody = (
        <PaymentStep
          onStepNavigation={handleStepNavigation}
          customerData={customerData}
          cartDetails={cartDetails}
          subtotalExclVAT={subtotalExclVAT}
          shippingCost={shippingCost}
          totalVAT={totalVAT}
          ticketVatCents={ticketVatCents}
          merchVatCents={merchVatCents}
          finalTotal={finalTotal}
          regionLabel={getRegionLabel()}
          selectedRegion={selectedRegion}
          shippingRegion={selectedRegion as ShippingRegion}
          isTicketOnlyCart={isTicketOnlyCart()}
          hasTickets={hasTickets()}
          paymentRefreshKey={paymentRefreshKey}
          orderTotals={orderTotals}
          currency={checkoutCurrency}
        />
      );
    } else {
      stepBody = (
        <CartView
          cartDetails={cartDetails}
          incrementItem={incrementItem}
          decrementItem={decrementItem}
          removeItem={removeItem}
          subtotalExclVAT={subtotalExclVAT}
          shippingCost={shippingCost}
          totalVAT={totalVAT}
          ticketVatCents={ticketVatCents}
          merchVatCents={merchVatCents}
          finalTotal={finalTotal}
          regionLabel={getRegionLabel()}
          selectedRegion={selectedRegion}
          onProceedToCheckout={handleProceedToCheckout}
          isTicketOnlyCart={isTicketOnlyCart()}
          hasTickets={hasTickets()}
          currency={checkoutCurrency}
        />
      );
    }

    // One shell for every checkout step so width + breadcrumbs stay put.
    body = (
      <div className="cart-pad">
        <StepIndicator
          currentStep={checkoutStep}
          onStepClick={handleStepNavigation}
          completedSteps={getCompletedSteps()}
          includeTicketDetails={includeTicketDetailsStep}
        />
        <CartStep key={checkoutStep}>{stepBody}</CartStep>
      </div>
    );
  }

  return (
    <CartEmbedContext.Provider value={embedded}>
      {body}
    </CartEmbedContext.Provider>
  );
};

export default CartPage;
