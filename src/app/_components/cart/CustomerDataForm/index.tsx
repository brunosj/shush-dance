'use client';

import React, { useState } from 'react';

import { useShipping } from '@/app/_providers/ShippingProvider';

export interface CustomerData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  customerNotes: string;
}

interface CustomerDataFormProps {
  onSubmit: (data: CustomerData) => void;
  isSubmitting?: boolean;
  initialData?: CustomerData | null;
}

const CustomerDataForm: React.FC<CustomerDataFormProps> = ({
  onSubmit,
  isSubmitting = false,
  initialData = null,
}) => {
  const { selectedRegion: _selectedRegion, getRegionLabel } = useShipping();

  const [formData, setFormData] = useState<CustomerData>({
    firstName: initialData?.firstName || '',
    lastName: initialData?.lastName || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    street: initialData?.street || '',
    city: initialData?.city || '',
    postalCode: initialData?.postalCode || '',
    country: initialData?.country || '',
    customerNotes: initialData?.customerNotes || '',
  });

  const [errors, setErrors] = useState<Partial<CustomerData>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<CustomerData> = {};

    if (!formData.firstName.trim())
      newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    if (!formData.street.trim())
      newErrors.street = 'Street address is required';
    if (!formData.city.trim()) newErrors.city = 'City is required';
    if (!formData.postalCode.trim())
      newErrors.postalCode = 'Postal code is required';
    if (!formData.country.trim()) newErrors.country = 'Country is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
    if (errors[name as keyof CustomerData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  return (
    <div className="commerce-panel">
      <h3 className="font-semibold mb-4">Customer Information</h3>
      <p className="commerce-muted mb-4">
        Shipping to: <strong>{getRegionLabel()}</strong>
      </p>

      <form onSubmit={handleSubmit} className="space-y-4 text-sm lg:text-base">
        {/* Name Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="firstName" className="commerce-label">
              First Name *
            </label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              value={formData.firstName}
              onChange={handleInputChange}
              className={`commerce-field ${errors.firstName ? 'border-red-600' : ''}`}
              disabled={isSubmitting}
            />
            {errors.firstName && (
              <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>
            )}
          </div>

          <div>
            <label htmlFor="lastName" className="commerce-label">
              Last Name *
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              value={formData.lastName}
              onChange={handleInputChange}
              className={`commerce-field ${errors.lastName ? 'border-red-600' : ''}`}
              disabled={isSubmitting}
            />
            {errors.lastName && (
              <p className="text-red-500 text-xs mt-1">{errors.lastName}</p>
            )}
          </div>
        </div>

        {/* Contact Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="email" className="commerce-label">
              Email Address *
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className={`commerce-field ${errors.email ? 'border-red-600' : ''}`}
              disabled={isSubmitting}
            />
            {errors.email && (
              <p className="text-red-500 text-xs mt-1">{errors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="phone" className="commerce-label">
              Phone Number
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              className="commerce-field"
              disabled={isSubmitting}
            />
          </div>
        </div>

        {/* Address Fields */}
        <div>
          <label htmlFor="street" className="commerce-label">
            Street Address *
          </label>
          <input
            type="text"
            id="street"
            name="street"
            value={formData.street}
            onChange={handleInputChange}
            className={`commerce-field ${errors.street ? 'border-red-600' : ''}`}
            disabled={isSubmitting}
          />
          {errors.street && (
            <p className="text-red-500 text-xs mt-1">{errors.street}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="city" className="commerce-label">
              City *
            </label>
            <input
              type="text"
              id="city"
              name="city"
              value={formData.city}
              onChange={handleInputChange}
              className={`commerce-field ${errors.city ? 'border-red-600' : ''}`}
              disabled={isSubmitting}
            />
            {errors.city && (
              <p className="text-red-500 text-xs mt-1">{errors.city}</p>
            )}
          </div>

          <div>
            <label htmlFor="postalCode" className="commerce-label">
              Postal Code *
            </label>
            <input
              type="text"
              id="postalCode"
              name="postalCode"
              value={formData.postalCode}
              onChange={handleInputChange}
              className={`commerce-field ${errors.postalCode ? 'border-red-600' : ''}`}
              disabled={isSubmitting}
            />
            {errors.postalCode && (
              <p className="text-red-500 text-xs mt-1">{errors.postalCode}</p>
            )}
          </div>

          <div>
            <label htmlFor="country" className="commerce-label">
              Country *
            </label>
            <input
              type="text"
              id="country"
              name="country"
              value={formData.country}
              onChange={handleInputChange}
              className={`commerce-field ${errors.country ? 'border-red-600' : ''}`}
              disabled={isSubmitting}
            />
            {errors.country && (
              <p className="text-red-500 text-xs mt-1">{errors.country}</p>
            )}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="customerNotes" className="commerce-label">
            Order Notes (Optional)
          </label>
          <textarea
            id="customerNotes"
            name="customerNotes"
            value={formData.customerNotes}
            onChange={handleInputChange}
            rows={3}
            className="commerce-field min-h-[80px]"
            placeholder="Any special instructions or notes for your order..."
            disabled={isSubmitting}
          />
        </div>

        <div className="pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="commerce-btn-primary"
          >
            {isSubmitting ? 'Processing...' : 'Continue to Payment'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CustomerDataForm;
