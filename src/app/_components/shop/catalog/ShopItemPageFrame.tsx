import React from 'react';

/** Full-width board chrome for shop / release item pages (matches former expand row). */
export function ShopItemPageFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="board-list board-list--shop">
      <div className="board-row board-row--full">
        <div className="board-item board-item--expanded relative overflow-hidden bg-pri py-0">
          {children}
        </div>
      </div>
    </div>
  );
}
