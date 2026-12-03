'use client';

import React from 'react';

import Button from '../../../_components/Button';
import { Reveal } from '../../../_components/Reveal';

const ErrorPage: React.FC = () => {
  return (
    <Reveal
      immediate
      variant="fadeUp"
      className="page-pad mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center space-y-6 pb-12 text-center"
    >
      <h1 className="font-bold">Payment unsuccessful</h1>
      <p>The payment was not successful. Please try again.</p>
      <div>
        <Button href="/cart" label="Return to Cart" />
      </div>
    </Reveal>
  );
};

export default ErrorPage;
