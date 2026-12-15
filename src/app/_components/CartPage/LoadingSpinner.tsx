import React from 'react';

import { Reveal } from '../Reveal';

const LoadingSpinner: React.FC<{ message?: string }> = ({
  message = 'Processing...',
}) => {
  return (
    <Reveal
      immediate
      variant="fadeIn"
      className="cart-pad mx-2 mb-12 max-w-3xl text-center md:mx-auto"
    >
      <div className="flex min-h-[300px] flex-col items-center justify-center space-y-6">
        <div className="h-16 w-16 animate-spin rounded-full border-b-2 border-black"></div>
        <h2 className="text-xl font-semibold">{message}</h2>
      </div>
    </Reveal>
  );
};

export default LoadingSpinner;
