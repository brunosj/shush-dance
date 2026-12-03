'use client';

import { useMemo, useState, type ReactNode } from 'react';

import type { Merch, Release, Sale, TicketSale } from '../../../payload/payload-types';
import {
  exportLabelMerchForBooks,
  exportStockSnapshot,
  exportTicketSalesForBooks,
  getPreviousCalendarMonthRange,
  listYearBoundarySales,
} from '../../../utilities/bookkeepingExports';
import { DateRangePicker } from '../SalesDashboard/DateRangePicker';

interface BookkeepingDashboardProps {
  ticketSales: TicketSale[];
  sales: Sale[];
  merch: Merch[];
  releases: Release[];
}

export function BookkeepingDashboard({
  ticketSales,
  sales,
  merch,
  releases,
}: BookkeepingDashboardProps) {
  const [defaultStart, defaultEnd] = getPreviousCalendarMonthRange();
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([
    defaultStart,
    defaultEnd,
  ]);

  const yearBoundary = useMemo(
    () => listYearBoundarySales(ticketSales, dateRange),
    [ticketSales, dateRange],
  );

  return (
    <div className="space-y-8">
      <Card title="Filing exports (sevdesk Belege)">
        <p className="text-sm text-gray-600 mb-4">
          No buyer names on ticket exports. Book sale-date bundles against a
          Stripe clearing account; payout timing may differ from Qonto until
          payout ids are stored.
        </p>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Date range
        </label>
        <div className="mb-6 max-w-md">
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            onClick={() => exportTicketSalesForBooks(ticketSales, dateRange)}
          >
            Export ticket sales
          </button>
          <button
            type="button"
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
            onClick={() => exportLabelMerchForBooks(sales, dateRange)}
          >
            Export label &amp; merch
          </button>
          <button
            type="button"
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
            onClick={() => exportStockSnapshot(merch, releases)}
          >
            Export stock snapshot
          </button>
        </div>
      </Card>

      <Card title="Tickets across the year boundary">
        <p className="text-sm text-gray-600 mb-4">
          Paid sales in the range whose event is in a later calendar year —
          check before GmbH year-end (deferred revenue).
        </p>
        {yearBoundary.length === 0 ? (
          <p className="text-sm text-gray-500">None in this range.</p>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-md border border-gray-200 text-sm">
            {yearBoundary.map((sale) => (
              <li
                key={sale.id}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="font-medium">
                    {sale.eventTitle || 'Unknown event'}
                  </span>
                  <span className="text-gray-500">
                    {' '}
                    · {sale.ticketNumber}
                  </span>
                </div>
                <div className="text-gray-600 tabular-nums">
                  Sale {new Date(sale.createdAt).toLocaleDateString('de-DE')} →
                  Event{' '}
                  {sale.eventDate
                    ? new Date(sale.eventDate).toLocaleDateString('de-DE')
                    : 'TBA'}
                  {' · '}
                  €{(sale.ticketTotals?.total ?? 0).toFixed(2)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      {children}
    </section>
  );
}