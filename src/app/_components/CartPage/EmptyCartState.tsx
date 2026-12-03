import React from 'react';

import { Reveal } from '../Reveal';

const EmptyCartState: React.FC = () => {
  return (
    <Reveal
      immediate
      variant="fadeUp"
      className="page-pad mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center space-y-3 pb-12 text-center"
    >
      <h2 className="text-2xl font-bold">Your cart is empty</h2>
      <p className="text-gray-600">
        Check out our releases and merch to add some items to your cart.
      </p>
    </Reveal>
  );
};

export default EmptyCartState;
