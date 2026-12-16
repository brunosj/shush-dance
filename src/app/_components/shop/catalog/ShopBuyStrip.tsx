import React from 'react';

type ShopBuyStripProps = {
  price?: number | null;
  children: React.ReactNode;
};

export function ShopBuyStrip({ price, children }: ShopBuyStripProps) {
  return (
    <div className="flex flex-col items-start gap-3 pt-2 pb-4">
      {price && price > 0 ? (
        <p className="listing-copy text-base font-medium tabular-nums">
          €{price.toFixed(2)}
        </p>
      ) : null}
      {children}
    </div>
  );
}
