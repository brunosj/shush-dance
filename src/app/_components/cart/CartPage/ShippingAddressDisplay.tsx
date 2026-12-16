import React from 'react';

import { CustomerData } from '@/app/_providers/CheckoutProvider';

interface ShippingAddressDisplayProps {
  customerData: CustomerData | null;
  onEditCustomerInfo: () => void;
}

const ShippingAddressDisplay: React.FC<ShippingAddressDisplayProps> = ({
  customerData,
  onEditCustomerInfo,
}) => {
  return (
    <div className="commerce-panel">
      <h4 className="font-semibold mb-4">Customer & Shipping Info</h4>
      <div className="text-sm">
        <p className="font-medium">
          {customerData?.firstName} {customerData?.lastName}
        </p>
        <p className="commerce-muted">{customerData?.email}</p>
        <p className="mt-2">{customerData?.street}</p>
        <p>
          {customerData?.city}, {customerData?.postalCode}
        </p>
        <p>{customerData?.country}</p>
        {customerData?.phone && (
          <p className="mt-2">Phone: {customerData.phone}</p>
        )}
        {customerData?.customerNotes && (
          <div className="mt-3 border-t border-brand-gray pt-3">
            <p className="catalog-meta mb-1">Order Notes:</p>
            <p className="text-sm">{customerData.customerNotes}</p>
          </div>
        )}
      </div>

      {/* Edit Customer Info Button */}
      <button onClick={onEditCustomerInfo} className="btn-text mt-4">
        Edit customer information
      </button>
    </div>
  );
};

export default ShippingAddressDisplay;
