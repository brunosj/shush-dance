'use client';

import React, { useContext } from 'react';

import { CartEmbedContext, CartStep } from './CartStep';

const EmptyCartState: React.FC = () => {
  const embedded = useContext(CartEmbedContext);
  const message = (
    <>
      <h2 className="listing-title">Your cart is empty</h2>
    </>
  );

  if (embedded) {
    return (
      <div className="flex w-full flex-1 flex-col items-center justify-center px-2 text-center">
        <div className="max-w-sm space-y-3">{message}</div>
      </div>
    );
  }

  return (
    <CartStep className="cart-pad flex min-h-[50vh] flex-col items-center justify-center space-y-3 text-center">
      {message}
    </CartStep>
  );
};

export default EmptyCartState;
