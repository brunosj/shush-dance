'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';

import type { Event, TicketSale } from '../../../payload/payload-types';
import { formatPayloadAnswerSetsForDisplay } from '../../../utilities/buyerQuestions';
import {
  type CheckoutCurrency,
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from '../../../utilities/currency';
import { downloadXlsx } from '../../../utilities/downloadXlsx';
import {
  DEFAULT_TICKET_VAT_RATE,
  splitGrossIntoNetAndVatCents,
} from '../../../utilities/tax';
import { buildCheckoutAnswersExportRows } from '../../../utilities/ticketAnswersExport';
import { formatCurrency } from '../../_utilities/formatters';

/** Standard Stripe DE/EEA card rate used for EUR dashboard fee estimates only. */
const STRIPE_FEE_PERCENT = 1.5;
const STRIPE_FEE_FIXED_EUR = 0.25;

interface TicketSalesSummaryProps {
  ticketSales: TicketSale[];
}

interface EventTierSummary {
  eventId: string;
  eventTitle: string;
  eventDate?: string | null;
  eventLocation?: string | null;
  currency: CheckoutCurrency;
  tiers: {
    [tierName: string]: {
      quantity: number;
      revenue: number;
      salesCount: number;
    };
  };
  totalQuantity: number;
  totalRevenue: number;
  totalVat: number;
  totalNet: number;
  stripeFees: number;
  /** True when at least one sale on this event is still using an estimated fee. */
  stripeFeesEstimated: boolean;
  realNet: number;
  totalSales: number;
  tickets: TicketSale[];
}

type DoorSync = 'synced' | 'pending' | 'failed';

function eventDoorQrEnabled(ticketSale: TicketSale): boolean {
  const event = ticketSale.event;
  if (typeof event !== 'object' || event === null) return false;
  return Boolean((event as Event).doorQrCheckIn);
}

function doorSyncOf(ticketSale: TicketSale): DoorSync | null {
  const value = (ticketSale as TicketSale & { doorSync?: string }).doorSync;
  if (value === 'synced' || value === 'pending' || value === 'failed') {
    return value;
  }
  return null;
}

function getSaleCurrency(ticketSale: TicketSale): CheckoutCurrency {
  if (ticketSale.currency) return normalizeCurrency(ticketSale.currency);
  if (
    typeof ticketSale.event === 'object' &&
    ticketSale.event !== null &&
    'currency' in ticketSale.event
  ) {
    return normalizeCurrency(
      (ticketSale.event as Event & { currency?: string }).currency,
    );
  }
  return DEFAULT_CURRENCY;
}

function getSaleGross(ticketSale: TicketSale): number {
  if (typeof ticketSale.ticketTotals?.total === 'number') {
    return ticketSale.ticketTotals.total;
  }
  return ticketSale.tickets.reduce(
    (sum, ticket) => sum + (ticket.lineTotal || 0),
    0,
  );
}

function getSaleVat(ticketSale: TicketSale): number {
  if (
    typeof ticketSale.ticketTotals?.vat === 'number' &&
    ticketSale.ticketTotals.vat > 0
  ) {
    return ticketSale.ticketTotals.vat;
  }

  const lineVat = ticketSale.tickets.reduce(
    (sum, ticket) => sum + (ticket.vatAmount || 0),
    0,
  );
  if (lineVat > 0) return lineVat;

  const grossCents = Math.round(getSaleGross(ticketSale) * 100);
  return (
    splitGrossIntoNetAndVatCents(grossCents, DEFAULT_TICKET_VAT_RATE).vatCents /
    100
  );
}

function estimateStripeFee(
  grossAmount: number,
  currency: CheckoutCurrency,
): number {
  if (grossAmount <= 0) return 0;
  // Only estimate for EUR; GBP without a stored fee is shown as 0 estimated
  // so we never invent a €0.25 fee in pounds.
  if (currency !== 'EUR') return 0;
  return (
    Math.round(
      (grossAmount * (STRIPE_FEE_PERCENT / 100) + STRIPE_FEE_FIXED_EUR) * 100,
    ) / 100
  );
}

function getSaleStripeFee(ticketSale: TicketSale): {
  fee: number;
  estimated: boolean;
} {
  if (typeof ticketSale.stripeFee === 'number' && ticketSale.stripeFee >= 0) {
    return { fee: ticketSale.stripeFee, estimated: false };
  }
  const currency = getSaleCurrency(ticketSale);
  return {
    fee: estimateStripeFee(getSaleGross(ticketSale), currency),
    estimated: currency === 'EUR',
  };
}

function qrCodesSent(sale: TicketSale): boolean {
  return Boolean(sale.qrEmailSent);
}

function onDoorList(sale: TicketSale): boolean {
  return doorSyncOf(sale) === 'synced';
}

function YesNo({ value }: { value: boolean }) {
  return (
    <span className={value ? 'font-medium text-green-800' : 'text-gray-500'}>
      {value ? 'Yes' : 'No'}
    </span>
  );
}

export function TicketSalesSummary({ ticketSales }: TicketSalesSummaryProps) {
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set());

  const toggleEventExpansion = (eventId: string) => {
    const newExpanded = new Set(expandedEvents);
    if (newExpanded.has(eventId)) {
      newExpanded.delete(eventId);
    } else {
      newExpanded.add(eventId);
    }
    setExpandedEvents(newExpanded);
  };

  // Aggregate ticket sales by event and tier
  const eventSummaries = ticketSales.reduce(
    (acc, ticketSale) => {
      // Skip if no event or payment not complete
      if (!ticketSale.event || ticketSale.paymentStatus !== 'paid') {
        return acc;
      }

      let eventId: string;
      let eventTitle: string;

      if (typeof ticketSale.event === 'string') {
        eventId = ticketSale.event;
        eventTitle = ticketSale.eventTitle || 'Unknown Event';
      } else if (
        typeof ticketSale.event === 'object' &&
        ticketSale.event !== null
      ) {
        eventId = ticketSale.event.id;
        eventTitle = ticketSale.event.title || 'Unknown Event';
      } else {
        return acc;
      }

      if (!acc[eventId]) {
        acc[eventId] = {
          eventId,
          eventTitle,
          eventDate: ticketSale.eventDate,
          eventLocation: ticketSale.eventLocation,
          currency: getSaleCurrency(ticketSale),
          tiers: {},
          totalQuantity: 0,
          totalRevenue: 0,
          totalVat: 0,
          totalNet: 0,
          stripeFees: 0,
          stripeFeesEstimated: false,
          realNet: 0,
          totalSales: 0,
          tickets: [],
        };
      }

      // Add ticket sale to the event's tickets array
      acc[eventId].tickets.push(ticketSale);

      // Process each ticket in the tickets array
      ticketSale.tickets.forEach((ticket) => {
        const tierName = ticket.ticketName || 'Unknown Tier';

        if (!acc[eventId].tiers[tierName]) {
          acc[eventId].tiers[tierName] = {
            quantity: 0,
            revenue: 0,
            salesCount: 0,
          };
        }

        const quantity = ticket.quantity || 0;
        const lineTotal = ticket.lineTotal || 0;

        acc[eventId].tiers[tierName].quantity += quantity;
        acc[eventId].tiers[tierName].revenue += lineTotal;
        acc[eventId].tiers[tierName].salesCount += 1;

        acc[eventId].totalQuantity += quantity;
        acc[eventId].totalRevenue += lineTotal;
      });

      const saleGross = getSaleGross(ticketSale);
      const saleVat = getSaleVat(ticketSale);
      const saleNet = Math.max(0, saleGross - saleVat);
      const { fee: saleStripeFee, estimated } = getSaleStripeFee(ticketSale);

      acc[eventId].totalVat += saleVat;
      acc[eventId].totalNet += saleNet;
      acc[eventId].stripeFees += saleStripeFee;
      if (estimated) acc[eventId].stripeFeesEstimated = true;
      acc[eventId].realNet += Math.max(0, saleNet - saleStripeFee);
      acc[eventId].totalSales += 1;

      return acc;
    },
    {} as { [eventId: string]: EventTierSummary },
  );

  const sortedEvents = Object.values(eventSummaries).sort((a, b) => {
    if (a.eventDate && b.eventDate) {
      return new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime();
    }
    return b.totalRevenue - a.totalRevenue;
  });

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'TBA';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTotalQuantity = (ticketSale: TicketSale) => {
    return ticketSale.tickets.reduce(
      (total, ticket) => total + (ticket.quantity || 0),
      0,
    );
  };

  const formatSaleTicketDetails = (ticketSale: TicketSale) => {
    return (ticketSale.tickets || [])
      .map((line) => {
        const detail = formatPayloadAnswerSetsForDisplay(line.answerSets);
        return detail ? `${line.ticketName}: ${detail}` : '';
      })
      .filter(Boolean)
      .join(' | ');
  };

  const saleHasCheckoutAnswers = (ticketSale: TicketSale) =>
    (ticketSale.tickets || []).some((line) =>
      formatPayloadAnswerSetsForDisplay(line.answerSets),
    );

  const eventHasCheckoutAnswers = (event: EventTierSummary) =>
    event.tickets.some(saleHasCheckoutAnswers);

  const formatCombinedStatus = (ticketSale: TicketSale) => {
    const ticket = ticketSale.status;
    const payment = ticketSale.paymentStatus;
    if (payment && ticket !== payment) {
      return `${payment} · ${ticket}`;
    }
    return ticket;
  };

  const combinedStatusColor = (ticketSale: TicketSale) => {
    if (
      ticketSale.paymentStatus === 'refunded' ||
      ticketSale.status === 'refunded'
    ) {
      return 'bg-orange-100 text-orange-800';
    }
    if (ticketSale.paymentStatus === 'failed') {
      return 'bg-red-100 text-red-800';
    }
    if (ticketSale.paymentStatus === 'pending') {
      return 'bg-yellow-100 text-yellow-800';
    }
    return getStatusColor(ticketSale.status);
  };

  const _getEventTitle = (event: string | Event | null | undefined) => {
    if (!event) return 'N/A';
    if (typeof event === 'string') return 'Event ID: ' + event;
    return event.title || 'Unknown Event';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'used':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'refunded':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const exportEventToExcel = (event: EventTierSummary) => {
    const currency = event.currency || DEFAULT_CURRENCY;
    const exportData = event.tickets.map((ticketSale) => {
      const totalQty = getTotalQuantity(ticketSale);
      const ticketDetails = formatSaleTicketDetails(ticketSale);

      return {
        'Ticket Number': ticketSale.ticketNumber,
        Date: formatDateTime(ticketSale.createdAt),
        'First Name': ticketSale.firstName,
        'Last Name': ticketSale.lastName,
        Email: ticketSale.customerEmail,
        Phone: ticketSale.customerPhone || '',
        Event: event.eventTitle,
        'Event Date': formatDate(event.eventDate),
        Location: event.eventLocation || '',
        Currency: currency,
        Tier: ticketSale.ticketTier,
        Quantity: totalQty,
        [`Subtotal (${currency})`]: ticketSale.ticketTotals.subtotal.toFixed(2),
        [`VAT (${currency})`]: ticketSale.ticketTotals.vat.toFixed(2),
        [`Total (${currency})`]: ticketSale.ticketTotals.total.toFixed(2),
        Status: ticketSale.status,
        'Payment Status': ticketSale.paymentStatus,
        'Payment Method': ticketSale.paymentMethod,
        'Transaction ID': ticketSale.transactionId || '',
        'Customer Notes': ticketSale.customerNotes || '',
        'Ticket details': ticketDetails,
      };
    });

    const colWidths = [
      { wch: 15 },
      { wch: 18 },
      { wch: 15 },
      { wch: 15 },
      { wch: 25 },
      { wch: 15 },
      { wch: 30 },
      { wch: 12 },
      { wch: 20 },
      { wch: 10 },
      { wch: 10 },
      { wch: 12 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
      { wch: 15 },
      { wch: 20 },
      { wch: 30 },
      { wch: 36 },
    ];

    const eventName = event.eventTitle.replace(/[^a-z0-9]/gi, '_');
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `Ticket_Sales_${eventName}_${dateStr}.xlsx`;

    downloadXlsx(filename, 'Ticket Sales', exportData, colWidths);
  };

  const exportCheckoutAnswersToExcel = (event: EventTierSummary) => {
    const { rows, questionColumns } = buildCheckoutAnswersExportRows(
      event.tickets,
      {
        title: event.eventTitle,
        date: event.eventDate,
        location: event.eventLocation,
      },
    );

    if (rows.length === 0) {
      toast('No checkout answers for this event yet.');
      return;
    }

    const prefixColWidths = [
      { wch: 15 },
      { wch: 18 },
      { wch: 15 },
      { wch: 15 },
      { wch: 25 },
      { wch: 15 },
      { wch: 30 },
      { wch: 22 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
    ];
    const colWidths = [
      ...prefixColWidths,
      ...questionColumns.map(() => ({ wch: 22 })),
    ];

    const eventName = event.eventTitle.replace(/[^a-z0-9]/gi, '_');
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `Ticket_Checkout_Answers_${eventName}_${dateStr}.xlsx`;

    downloadXlsx(filename, 'Checkout answers', rows, colWidths);
  };

  // Calculate overall totals split by currency (never sum EUR + GBP).
  const overallByCurrency = sortedEvents.reduce(
    (acc, event) => {
      const currency = event.currency || DEFAULT_CURRENCY;
      if (!acc[currency]) {
        acc[currency] = {
          totalQuantity: 0,
          totalRevenue: 0,
          totalVat: 0,
          totalNet: 0,
          stripeFees: 0,
          stripeFeesEstimated: false,
          realNet: 0,
          totalSales: 0,
        };
      }
      const bucket = acc[currency];
      bucket.totalQuantity += event.totalQuantity;
      bucket.totalRevenue += event.totalRevenue;
      bucket.totalVat += event.totalVat;
      bucket.totalNet += event.totalNet;
      bucket.stripeFees += event.stripeFees;
      if (event.stripeFeesEstimated) bucket.stripeFeesEstimated = true;
      bucket.realNet += event.realNet;
      bucket.totalSales += event.totalSales;
      return acc;
    },
    {} as Record<
      CheckoutCurrency,
      {
        totalQuantity: number;
        totalRevenue: number;
        totalVat: number;
        totalNet: number;
        stripeFees: number;
        stripeFeesEstimated: boolean;
        realNet: number;
        totalSales: number;
      }
    >,
  );

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex justify-between items-start mb-6 gap-4">
        <div>
          <h2 className="text-lg font-semibold">
            Ticket Sales Summary (By Event & Tier)
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Stripe fees use the real amount from Stripe when available. Older
            EUR sales without a stored fee fall back to {STRIPE_FEE_PERCENT}% +{' '}
            {formatCurrency(STRIPE_FEE_FIXED_EUR, 'EUR')} per order.
          </p>
        </div>
        {sortedEvents.length > 0 && (
          <div className="text-right shrink-0 space-y-3">
            {(Object.keys(overallByCurrency) as CheckoutCurrency[]).map(
              (currency) => {
                const totals = overallByCurrency[currency];
                return (
                  <div key={currency}>
                    <p className="text-sm text-gray-500">
                      Overall net ({currency})
                      {totals.stripeFeesEstimated ? ' (partially est.)' : ''}
                    </p>
                    <p className="text-lg font-bold text-blue-600">
                      {formatCurrency(totals.realNet, currency)}
                    </p>
                    <p className="text-xs text-gray-400">
                      {formatCurrency(totals.totalRevenue, currency)} collected
                      · {formatCurrency(totals.totalVat, currency)} VAT ·{' '}
                      {formatCurrency(totals.stripeFees, currency)} Stripe
                      {totals.stripeFeesEstimated ? ' (incl. est.)' : ''}
                    </p>
                  </div>
                );
              },
            )}
          </div>
        )}
      </div>

      <div className="space-y-6">
        {sortedEvents.length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            No paid ticket sales found
          </p>
        ) : (
          sortedEvents.map((event) => (
            <div
              key={event.eventId}
              className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="p-4 bg-white">
                <div className="flex flex-col gap-4 lg:flex-row lg:justify-between lg:items-start mb-4 pb-3 border-b border-gray-100">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base mb-1">
                      {event.eventTitle}
                    </h3>
                    <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                      {event.eventDate && (
                        <span className="flex items-center gap-1">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                          {formatDate(event.eventDate)}
                        </span>
                      )}
                      {event.eventLocation && (
                        <span className="flex items-center gap-1">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                          {event.eventLocation}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-left lg:text-right shrink-0">
                    <p className="text-sm font-medium text-gray-600">
                      {event.totalQuantity} tickets · {event.totalSales} orders
                    </p>
                    {event.tickets.some((sale) => {
                      if (!eventDoorQrEnabled(sale)) return false;
                      const sync = doorSyncOf(sale);
                      return sync === 'pending' || sync === 'failed';
                    }) ? (
                      <p className="text-xs font-medium text-amber-800">
                        Not all orders are on the door list
                      </p>
                    ) : null}
                    <p className="text-lg font-bold text-blue-600">
                      {formatCurrency(event.realNet, event.currency)}
                    </p>
                    <p className="text-xs text-gray-500 mb-2">
                      net income
                      {event.stripeFeesEstimated
                        ? ' (Stripe partially est.)'
                        : ''}
                      {' · '}
                      {event.currency}
                    </p>
                    <dl className="text-xs text-gray-500 space-y-0.5 text-right">
                      <div className="flex justify-end gap-2">
                        <dt>Collected</dt>
                        <dd className="tabular-nums min-w-[72px]">
                          {formatCurrency(event.totalRevenue, event.currency)}
                        </dd>
                      </div>
                      <div className="flex justify-end gap-2">
                        <dt>− VAT</dt>
                        <dd className="tabular-nums min-w-[72px]">
                          {formatCurrency(event.totalVat, event.currency)}
                        </dd>
                      </div>
                      <div className="flex justify-end gap-2">
                        <dt>Ex. VAT</dt>
                        <dd className="tabular-nums min-w-[72px]">
                          {formatCurrency(event.totalNet, event.currency)}
                        </dd>
                      </div>
                      <div className="flex justify-end gap-2">
                        <dt>
                          − Stripe
                          {event.stripeFeesEstimated ? ' (est.)' : ''}
                        </dt>
                        <dd className="tabular-nums min-w-[72px]">
                          {formatCurrency(event.stripeFees, event.currency)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                    Ticket Tiers
                  </p>
                  {Object.entries(event.tiers)
                    .sort(([, a], [, b]) => b.quantity - a.quantity)
                    .map(([tierName, tierData]) => (
                      <div
                        key={tierName}
                        className="flex justify-between items-center py-2 px-3 bg-gray-50 rounded-md"
                      >
                        <div className="flex-1">
                          <span className="text-sm font-medium">
                            {tierName}
                          </span>
                          <span className="text-xs text-gray-500 ml-2">
                            ({tierData.salesCount} orders)
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-sm text-gray-600">
                            <span className="font-semibold">
                              {tierData.quantity}
                            </span>{' '}
                            tickets
                          </span>
                          <span className="text-sm font-semibold text-gray-800 min-w-[80px] text-right">
                            {formatCurrency(tierData.revenue, event.currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>

                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-100">
                  <button
                    onClick={() => toggleEventExpansion(event.eventId)}
                    className="w-full sm:flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors text-sm"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d={
                          expandedEvents.has(event.eventId)
                            ? 'M5 15l7-7 7 7'
                            : 'M19 9l-7 7-7-7'
                        }
                      />
                    </svg>
                    {expandedEvents.has(event.eventId) ? 'Hide' : 'Show'} Ticket
                    Details ({event.tickets.length})
                  </button>
                  {eventHasCheckoutAnswers(event) ? (
                    <button
                      type="button"
                      onClick={() => exportCheckoutAnswersToExcel(event)}
                      title="Meal/allergy answers collected at checkout."
                      className="flex items-center justify-center gap-2 px-3 py-2 border border-green-600 text-green-700 bg-white rounded-md hover:bg-green-50 transition-colors text-xs sm:text-sm"
                    >
                      <svg
                        className="w-5 h-5 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      Export checkout answers
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => exportEventToExcel(event)}
                    className="flex items-center justify-center gap-2 px-3 py-2 border border-green-600 text-green-800 bg-green-50 rounded-md hover:bg-green-100 transition-colors text-xs sm:text-sm"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    Export XLSX
                  </button>
                </div>
              </div>

              {expandedEvents.has(event.eventId) && (
                <div className="border-t border-gray-200 bg-gray-50 p-3 md:p-4">
                  <div className="md:hidden space-y-3">
                    {event.tickets.map((ticketSale) => {
                      const details = saleHasCheckoutAnswers(ticketSale)
                        ? formatSaleTicketDetails(ticketSale)
                        : null;
                      return (
                        <div
                          key={ticketSale.id}
                          className="rounded-md border border-gray-200 bg-white p-3 text-sm"
                        >
                          <p className="font-medium">
                            {ticketSale.firstName} {ticketSale.lastName}
                          </p>
                          <p className="text-xs text-gray-500 font-mono">
                            {ticketSale.ticketNumber}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatDateTime(ticketSale.createdAt)} ·{' '}
                            {ticketSale.ticketTier || 'N/A'} · Qty{' '}
                            {getTotalQuantity(ticketSale)}
                          </p>
                          <p className="font-semibold mt-1">
                            {formatCurrency(
                              ticketSale.ticketTotals.total,
                              getSaleCurrency(ticketSale),
                            )}
                          </p>
                          {details ? (
                            <p className="text-xs text-gray-600 mt-2 break-words">
                              {details}
                            </p>
                          ) : null}
                          <span
                            className={`inline-block mt-2 px-2 py-1 rounded-full text-xs font-medium ${combinedStatusColor(ticketSale)}`}
                          >
                            {formatCombinedStatus(ticketSale)}
                          </span>
                          {eventDoorQrEnabled(ticketSale) ? (
                            <p className="mt-2 text-xs text-gray-600">
                              QR sent: <YesNo value={qrCodesSent(ticketSale)} />
                              {' · '}
                              On door list:{' '}
                              <YesNo value={onDoorList(ticketSale)} />
                            </p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                  <table className="hidden md:table w-full table-fixed divide-y divide-gray-200">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase w-[22%]">
                          Customer
                        </th>
                        <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase w-[14%]">
                          Date
                        </th>
                        <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase w-[14%]">
                          Tier
                        </th>
                        <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase w-[6%]">
                          Qty
                        </th>
                        <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase w-[12%]">
                          Total
                        </th>
                        <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase w-[12%]">
                          Status
                        </th>
                        <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase w-[10%]">
                          QR sent
                        </th>
                        <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase w-[10%]">
                          On list
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {event.tickets.map((ticketSale) => {
                        const details = saleHasCheckoutAnswers(ticketSale)
                          ? formatSaleTicketDetails(ticketSale)
                          : null;
                        return (
                          <tr key={ticketSale.id} className="hover:bg-gray-50">
                            <td className="px-2 py-2 text-sm align-top">
                              <p className="font-medium break-words">
                                {ticketSale.firstName} {ticketSale.lastName}
                              </p>
                              <p className="text-[11px] text-gray-500 font-mono break-all">
                                {ticketSale.ticketNumber}
                              </p>
                              {details ? (
                                <p className="text-xs text-gray-600 mt-1 break-words whitespace-normal">
                                  {details}
                                </p>
                              ) : null}
                            </td>
                            <td className="px-2 py-2 text-sm align-top">
                              {formatDateTime(ticketSale.createdAt)}
                            </td>
                            <td className="px-2 py-2 text-sm align-top break-words">
                              {ticketSale.ticketTier || 'N/A'}
                            </td>
                            <td className="px-2 py-2 text-sm font-semibold align-top">
                              {getTotalQuantity(ticketSale)}
                            </td>
                            <td className="px-2 py-2 text-sm font-medium align-top tabular-nums">
                              {formatCurrency(
                                ticketSale.ticketTotals.total,
                                getSaleCurrency(ticketSale),
                              )}
                            </td>
                            <td className="px-2 py-2 text-sm align-top">
                              <span
                                className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${combinedStatusColor(ticketSale)}`}
                              >
                                {formatCombinedStatus(ticketSale)}
                              </span>
                            </td>
                            <td className="px-2 py-2 text-sm align-top">
                              {eventDoorQrEnabled(ticketSale) ? (
                                <YesNo value={qrCodesSent(ticketSale)} />
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                            <td className="px-2 py-2 text-sm align-top">
                              {eventDoorQrEnabled(ticketSale) ? (
                                <YesNo value={onDoorList(ticketSale)} />
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
