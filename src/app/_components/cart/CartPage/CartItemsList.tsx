import React from 'react';
import { BsTrash3 } from 'react-icons/bs';
import { formatCurrencyString } from 'use-shopping-cart';

import {
  type CheckoutCurrency,
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from '@/utilities/currency';

interface CartItemsListProps {
  cartDetails: any;
  incrementItem: (id: string) => void;
  decrementItem: (id: string) => void;
  removeItem: (id: string) => void;
  currency?: CheckoutCurrency;
}

const CartItemsList: React.FC<CartItemsListProps> = ({
  cartDetails,
  incrementItem,
  decrementItem,
  removeItem,
  currency = DEFAULT_CURRENCY,
}) => {
  return (
    <ul className="space-y-4 pt-6">
      {Object.entries(cartDetails || {}).map(([key, item]: [string, any]) => {
        const productData = item?.product_data as any;
        const metadata = productData?.metadata || {};
        const variant = metadata.variant;
        const itemCurrency = normalizeCurrency(item?.currency || currency);

        const unitPrice = item?.price ? item.price / 100 : 0;
        const totalPrice = unitPrice * (item?.quantity || 1);

        return (
          <li
            key={key}
            className="flex justify-between flex-col border-b pb-3 lg:pb-6 space-y-2 border-brand-gray last:border-b-0 "
          >
            <div className="flex flex-col">
              <h4 className="font-bold ">{item?.name || 'Product'}</h4>
              <p className="commerce-muted">
                <span className="capitalize">
                  {item?.description || 'Unknown'}
                </span>
                {variant &&
                  ` | ${metadata.type === 'merch' ? 'Size' : 'Format'}: ${variant}`}{' '}
                |{' '}
                {formatCurrencyString({
                  value: Math.round(unitPrice * 100),
                  currency: itemCurrency,
                })}{' '}
                per item
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2 space-x-3">
              <button
                type="button"
                onClick={() => decrementItem(key)}
                className="btn-icon"
                disabled={item?.quantity <= 1}
              >
                -
              </button>
              <span className="text-sm">{item?.quantity}</span>
              <button
                type="button"
                onClick={() => incrementItem(key)}
                className="btn-icon"
              >
                +
              </button>
              <div className="h-6 border-l border-brand-gray"></div>
              <p>
                {formatCurrencyString({
                  value: Math.round(totalPrice * 100),
                  currency: itemCurrency,
                })}
              </p>
              <div className="h-6 border-l border-brand-gray"></div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => removeItem(key)}
              >
                <BsTrash3 className="w-4 h-4" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default CartItemsList;
