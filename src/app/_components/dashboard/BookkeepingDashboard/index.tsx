'use client';

import { type ReactNode, useMemo, useState } from 'react';

import type { Merch, Release, Sale, TicketSale } from '@/payload/payload-types';
import {
  exportLabelMerchForBooks,
  exportStockSnapshot,
  exportTicketSalesForBooks,
  getPreviousCalendarMonthRange,
  listYearBoundarySales,
} from '@/utilities/bookkeepingExports';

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
        <p className="commerce-muted mb-4">
          No buyer names on ticket exports. Book sale-date bundles against a
          Stripe clearing account; payout timing may differ from Qonto until
          payout ids are stored.
        </p>
        <label className="commerce-label mb-2">Date range</label>
        <div className="mb-6 max-w-md">
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="btn-solid"
            onClick={() => exportTicketSalesForBooks(ticketSales, dateRange)}
          >
            Export ticket sales
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => exportLabelMerchForBooks(sales, dateRange)}
          >
            Export label &amp; merch
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => exportStockSnapshot(merch, releases)}
          >
            Export stock snapshot
          </button>
        </div>
      </Card>

      <Card title="Tickets across the year boundary">
        <p className="commerce-muted mb-4">
          Paid sales in the range whose event is in a later calendar year —
          check before GmbH year-end (deferred revenue).
        </p>
        {yearBoundary.length === 0 ? (
          <p className="commerce-muted">None in this range.</p>
        ) : (
          <ul className="divide-y divide-brand-gray border border-black text-sm">
            {yearBoundary.map((sale) => (
              <li
                key={sale.id}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="font-medium">
                    {sale.eventTitle || 'Unknown event'}
                  </span>
                  <span className="text-meta"> · {sale.ticketNumber}</span>
                </div>
                <div className="text-meta tabular-nums">
                  Sale {new Date(sale.createdAt).toLocaleDateString('de-DE')} →
                  Event{' '}
                  {sale.eventDate
                    ? new Date(sale.eventDate).toLocaleDateString('de-DE')
                    : 'TBA'}
                  {' · '}€{(sale.ticketTotals?.total ?? 0).toFixed(2)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="commerce-panel">
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      {children}
    </section>
  );
}
