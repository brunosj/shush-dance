import React, { useState } from 'react';

import { CustomerData } from '@/app/_providers/CheckoutProvider';

import CustomerDataForm from '../CustomerDataForm';

interface CustomerInfoStepProps {
  onSubmit: (data: CustomerData) => void;
  isProcessing: boolean;
  customerData: CustomerData | null;
  isTicketOnlyCart?: boolean;
  includeTicketDetailsStep?: boolean;
}

const CustomerInfoStep: React.FC<CustomerInfoStepProps> = ({
  onSubmit,
  isProcessing,
  customerData,
  isTicketOnlyCart = false,
  includeTicketDetailsStep = false,
}) => {
  const [ticketCustomerData, setTicketCustomerData] = useState({
    firstName: customerData?.firstName || '',
    lastName: customerData?.lastName || '',
    email: customerData?.email || '',
  });

  const handleTicketFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      ticketCustomerData.firstName &&
      ticketCustomerData.lastName &&
      ticketCustomerData.email
    ) {
      const minimalCustomerData: CustomerData = {
        ...ticketCustomerData,
        phone: '',
        street: '',
        city: '',
        postalCode: '',
        country: '',
        customerNotes: '',
      };
      onSubmit(minimalCustomerData);
    }
  };

  if (isTicketOnlyCart) {
    return (
      <div className="commerce-panel">
        <h3 className="font-semibold mb-4">Customer Information</h3>
        <p className="commerce-muted mb-4">
          Please provide your name and email for ticket delivery.
        </p>
        <form
          onSubmit={handleTicketFormSubmit}
          className="space-y-4 text-sm lg:text-base"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="commerce-label">
                First Name *
              </label>
              <input
                type="text"
                id="firstName"
                value={ticketCustomerData.firstName}
                onChange={(e) =>
                  setTicketCustomerData((prev) => ({
                    ...prev,
                    firstName: e.target.value,
                  }))
                }
                className="commerce-field"
                required
                disabled={isProcessing}
              />
            </div>
            <div>
              <label htmlFor="lastName" className="commerce-label">
                Last Name *
              </label>
              <input
                type="text"
                id="lastName"
                value={ticketCustomerData.lastName}
                onChange={(e) =>
                  setTicketCustomerData((prev) => ({
                    ...prev,
                    lastName: e.target.value,
                  }))
                }
                className="commerce-field"
                required
                disabled={isProcessing}
              />
            </div>
          </div>
          <div>
            <label htmlFor="email" className="commerce-label">
              Email Address *
            </label>
            <input
              type="email"
              id="email"
              value={ticketCustomerData.email}
              onChange={(e) =>
                setTicketCustomerData((prev) => ({
                  ...prev,
                  email: e.target.value,
                }))
              }
              className="commerce-field"
              required
              disabled={isProcessing}
            />
          </div>
          <div className="pt-4">
            <button
              type="submit"
              disabled={isProcessing}
              className="commerce-btn-primary"
            >
              {isProcessing
                ? 'Processing...'
                : includeTicketDetailsStep
                  ? 'Continue to ticket details'
                  : 'Continue to payment'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <CustomerDataForm
      onSubmit={onSubmit}
      isSubmitting={isProcessing}
      initialData={customerData}
    />
  );
};

export default CustomerInfoStep;
