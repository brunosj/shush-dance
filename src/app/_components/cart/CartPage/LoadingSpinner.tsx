import React from 'react';

import { CartStep } from './CartStep';

const LoadingSpinner: React.FC<{ message?: string }> = ({
  message = 'Processing...',
}) => {
  return (
    <CartStep className="cart-pad text-center">
      <div className="flex min-h-[300px] flex-col items-center justify-center space-y-6">
        <div className="h-16 w-16 animate-spin rounded-full border-b-2 border-black"></div>
        <h2 className="text-xl font-semibold">{message}</h2>
      </div>
    </CartStep>
  );
};

export default LoadingSpinner;
