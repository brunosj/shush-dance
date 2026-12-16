'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { fetchInventory } from '@/app/_api/fetchInventory';
import { fetchSales } from '@/app/_api/fetchSales';
import { fetchTicketSales } from '@/app/_api/fetchTicketSales';
import { BookkeepingDashboard } from '@/app/_components/dashboard/BookkeepingDashboard';
import { SalesDashboard } from '@/app/_components/dashboard/SalesDashboard';
import { TicketSalesDashboard } from '@/app/_components/dashboard/TicketSalesDashboard';
import type { Merch, Release, Sale, TicketSale } from '@/payload/payload-types';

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
        className="flex flex-wrap gap-x-6 gap-y-2"
        aria-label="Dashboard sections"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewMode(tab.id)}
            className={`cursor-pointer py-2 text-sm transition-colors ${
              viewMode === tab.id
                ? 'text-black underline decoration-1 underline-offset-4'
                : 'text-meta hover:text-black'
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
        <div className="commerce-panel text-center">
          <p className="commerce-muted">Loading...</p>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        {renderHeader()}
        <div className="commerce-panel text-center">
          <p className="commerce-muted">
            {error}{' '}
            <Link href="/admin" className="textHover underline" target="_blank">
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
          <div className="commerce-panel text-center">
            <p className="commerce-muted">
              No music sales data available. Please{' '}
              <Link
                href="/admin"
                className="textHover underline"
                target="_blank"
              >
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
        <div className="commerce-panel text-center">
          <p className="commerce-muted">Loading ticket sales…</p>
        </div>
      </>
    );
  }

  const tickets = ticketData.ticketSales;

  return (
    <>
      {renderHeader()}
      <div className="commerce-panel mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="commerce-muted">
          Import missing Checkout Sessions and backfill Stripe fees.
        </p>
        <button
          type="button"
          onClick={handleStripeTicketSync}
          disabled={stripeSyncLoading}
          title="Imports missing historical ticket sales, then backfills Stripe processing fees."
          className="commerce-btn-primary shrink-0 sm:w-auto"
        >
          {stripeSyncLoading ? 'Syncing…' : 'Sync from Stripe'}
        </button>
      </div>
      {tickets.length === 0 ? (
        <div className="commerce-panel mb-4 border-dashed text-center">
          No ticket sales in the CMS yet. If you sold tickets outside the main
          checkout, use <strong>Sync from Stripe</strong> after logging into the
          admin, or{' '}
          <Link href="/admin" className="textHover underline" target="_blank">
            open the CMS
          </Link>
          .
        </div>
      ) : null}
      <TicketSalesDashboard initialTicketSales={tickets} />
    </>
  );
}
