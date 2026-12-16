'use client';

import React, { useMemo } from 'react';

import type { CheckoutStep } from '@/utilities/checkoutSteps';

interface StepIndicatorProps {
  currentStep: CheckoutStep;
  onStepClick?: (step: CheckoutStep) => void;
  completedSteps?: CheckoutStep[];
  includeTicketDetails?: boolean;
}

const StepIndicator: React.FC<StepIndicatorProps> = ({
  currentStep,
  onStepClick,
  completedSteps = [],
  includeTicketDetails = false,
}) => {
  const steps = useMemo(() => {
    const base: { key: CheckoutStep; label: string; number: number }[] = [
      { key: 'cart', label: 'Cart', number: 1 },
      { key: 'customer-info', label: 'Customer Info', number: 2 },
    ];
    if (includeTicketDetails) {
      base.push({
        key: 'ticket-details',
        label: 'Ticket Details',
        number: 3,
      });
    }
    base.push({
      key: 'payment',
      label: 'Review Order',
      number: includeTicketDetails ? 4 : 3,
    });
    return base;
  }, [includeTicketDetails]);

  const isStepClickable = (stepKey: CheckoutStep) => {
    return (
      stepKey === 'cart' ||
      completedSteps.includes(stepKey) ||
      stepKey === currentStep
    );
  };

  const handleStepClick = (stepKey: CheckoutStep) => {
    if (isStepClickable(stepKey) && onStepClick) {
      onStepClick(stepKey);
    }
  };

  return (
    <nav className="@container mb-8" aria-label="Checkout steps">
      <ol
        className={`grid gap-x-4 gap-y-2 ${
          steps.length > 3
            ? 'grid-cols-2 @min-[36rem]:grid-cols-4'
            : 'grid-cols-3'
        }`}
      >
        {steps.map((step) => {
          const isCompleted = completedSteps.includes(step.key);
          const isCurrent = step.key === currentStep;
          const isClickable = isStepClickable(step.key);

          return (
            <li key={step.key} className="min-w-0">
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => handleStepClick(step.key)}
                className={`catalog-meta w-full text-left tracking-wide normal-case ${
                  isCurrent
                    ? 'text-black underline decoration-1 underline-offset-4'
                    : isCompleted
                      ? 'text-black'
                      : 'text-meta'
                } ${isClickable ? 'textHover' : 'cursor-default'}`}
              >
                <span className="tabular-nums">{step.number}.</span>{' '}
                {step.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default StepIndicator;
