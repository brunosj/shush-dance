'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import type {
  Merch,
  Release,
  Sale,
  TicketSale,
} from '../../../../payload/payload-types';
import { fetchInventory } from '../../../_api/fetchInventory';
import { fetchSales } from '../../../_api/fetchSales';
import { fetchTicketSales } from '../../../_api/fetchTicketSales';
import { BookkeepingDashboard } from '../../../_components/BookkeepingDashboard';
import { SalesDashboard } from '../../../_components/SalesDashboard';
import { TicketSalesDashboard } from '../../../_components/TicketSalesDashboard';
import { syncStripeTicketSalesAction } from './actions';

type ViewMode = 'tickets' | 'music' | 'bookkeeping';

const TABS: { id: ViewMode; label: string }[] = [
  { id: 'tickets', label: 'Tickets' },
  { id: 'music', label: 'Music' },
  { id: 'bookkeeping', label: 'Bookkeeping' },
];

export function DashboardClient() {
  const [viewMode, setViewMode] = useState<ViewMode>('tickets');
  const [musicData, setMusicData] = useState<{
    sales: Sale[];
    lastSyncedAt: string | null;
  } | null>(null);
  const [ticketData, setTicketData] = useState<{
    ticketSales: TicketSale[];
  } | null>(null);
  const [bookkeepingData, setBookkeepingData] = useState<{
    ticketSales: TicketSale[];
    sales: Sale[];
    merch: Merch[];
    releases: Release[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stripeSyncLoading, setStripeSyncLoading] = useState(false);

  const loadView = useCallback(async (mode: ViewMode) => {
    try {
      setLoading(true);
      setError(null);

      if (mode === 'music') {
        const salesData = await fetchSales();
        setMusicData(salesData);
      } else if (mode === 'tickets') {
        const ticketSalesData = await fetchTicketSales();
        setTicketData(ticketSalesData);
      } else {
        const [tickets, salesBundle, inventory] = await Promise.all([
          fetchTicketSales(),
          fetchSales(),
          fetchInventory(),
        ]);
        setBookkeepingData({
          ticketSales: tickets.ticketSales,
          sales: salesBundle.sales,
          merch: inventory.merch,
          releases: inventory.releases,
        });
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
      setError('Failed to load data. Please try logging in again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadView(viewMode);
  }, [viewMode, loadView]);

  const handleStripeTicketSync = async () => {
    setStripeSyncLoading(true);
    try {
      const result = await syncStripeTicketSalesAction();
      if (result.ok === false) {
        toast.error(result.error);
        return;
      }

      const salesDetail = `${result.created} sales created, ${result.skipped} skipped${
        result.errors ? `, ${result.errors} row errors` : ''
      }`;
      const feesDetail = `${result.feesUpdated} fees updated${
        result.feesMissing ? `, ${result.feesMissing} missing fee` : ''
      }${result.feesWrongMode ? `, ${result.feesWrongMode} wrong mode` : ''}${
        result.feesErrors ? `, ${result.feesErrors} fee errors` : ''
      }`;

      if (
        result.checkoutSessionsListed === 0 &&
        result.created === 0 &&
        result.skipped === 0 &&
        result.feesUpdated === 0
      ) {
        toast.success(
          `Stripe sync: 0 checkout sessions in range (${result.windowSinceIso.slice(0, 10)} → ${result.windowUntilIso.slice(0, 10)}). Key mode: ${result.stripeKeyMode}.`,
          { duration: 8000 },
        );
      } else {
        toast.success(`Stripe sync: ${salesDetail}; ${feesDetail}`, {
          duration: 7000,
        });
      }
      const fresh = await fetchTicketSales();
      setTicketData(fresh);
    } catch (e) {
      console.error(e);
      toast.error('Stripe sync failed');
    } finally {
      setStripeSyncLoading(false);
    }
  };

  const renderHeader = () => (
    <div className="mb-8 space-y-4">
      <h1 className="text-3xl font-bold">Sales</h1>
      <nav
        className="flex flex-wrap gap-2 border-b border-gray-200 pb-px"
        aria-label="Dashboard sections"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewMode(tab.id)}
            className={`cursor-pointer px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              viewMode === tab.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );

  if (loading) {
    return (
      <>
        {renderHeader()}
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
          <p className="text-gray-500">Loading...</p>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        {renderHeader()}
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
          <p className="text-gray-500">
            {error}{' '}
            <Link href="/admin" className="text-blue-500" target="_blank">
              Login to CMS
            </Link>
          </p>
        </div>
      </>
    );
  }

  if (viewMode === 'bookkeeping' && bookkeepingData) {
    return (
      <>
        {renderHeader()}
        <BookkeepingDashboard
          ticketSales={bookkeepingData.ticketSales}
          sales={bookkeepingData.sales}
          merch={bookkeepingData.merch}
          releases={bookkeepingData.releases}
        />
      </>
    );
  }

  if (viewMode === 'music') {
    if (!musicData || musicData.sales.length === 0) {
      return (
        <>
          {renderHeader()}
          <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
            <p className="text-gray-500">
              No music sales data available. Please{' '}
              <Link href="/admin" className="text-blue-500" target="_blank">
                login
              </Link>{' '}
              to the CMS and refresh the page to access data.
            </p>
          </div>
        </>
      );
    }

    return (
      <>
        {renderHeader()}
        <SalesDashboard
          initialSales={musicData.sales}
          lastSyncedAt={musicData.lastSyncedAt}
        />
      </>
    );
  }

  if (!ticketData) {
    return (
      <>
        {renderHeader()}
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
          <p className="text-gray-500">Loading ticket sales…</p>
        </div>
      </>
    );
  }

  const tickets = ticketData.ticketSales;

  return (
    <>
      {renderHeader()}
      <div className="mb-6 flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-600">
          Import missing Checkout Sessions and backfill Stripe fees.
        </p>
        <button
          type="button"
          onClick={handleStripeTicketSync}
          disabled={stripeSyncLoading}
          title="Imports missing historical ticket sales, then backfills Stripe processing fees."
          className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {stripeSyncLoading ? 'Syncing…' : 'Sync from Stripe'}
        </button>
      </div>
      {tickets.length === 0 ? (
        <div className="mb-4 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 text-center text-gray-600">
          No ticket sales in the CMS yet. If you sold tickets outside the main
          checkout, use <strong>Sync from Stripe</strong> after logging into the
          admin, or{' '}
          <Link href="/admin" className="text-blue-500" target="_blank">
            open the CMS
          </Link>
          .
        </div>
      ) : null}
      <TicketSalesDashboard initialTicketSales={tickets} />
    </>
  );
}
