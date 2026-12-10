import type {
  Merch,
  Release,
  Sale,
  TicketSale,
} from '../payload/payload-types';
import { normalizeCurrency } from './currency';
import { downloadWorkbook } from './downloadWorkbook';

const POINTS_OF_SALE = [
  'bandcamp',
  'stripe',
  'paypal',
  'in-person',
  'promo',
] as const;

function formatIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatDateTimeIso(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getPreviousCalendarMonthRange(): [Date, Date] {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  return [start, end];
}

export function isYearBoundaryCrossing(sale: TicketSale): boolean {
  const saleDate = new Date(sale.createdAt);
  if (!sale.eventDate) return false;
  const eventDate = new Date(sale.eventDate);
  return eventDate.getFullYear() > saleDate.getFullYear();
}

function inDateRange(iso: string, range: [Date | null, Date | null]): boolean {
  if (!range[0] || !range[1]) return true;
  const d = new Date(iso);
  return d >= range[0] && d <= range[1];
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export function filterTicketSalesForBooks(
  ticketSales: TicketSale[],
  range: [Date | null, Date | null],
): TicketSale[] {
  return ticketSales.filter((sale) => {
    const paymentOk =
      sale.paymentStatus === 'paid' || sale.paymentStatus === 'refunded';
    return paymentOk && inDateRange(sale.createdAt, range);
  });
}

export function filterSalesForBooks(
  sales: Sale[],
  range: [Date | null, Date | null],
): Sale[] {
  return sales.filter((sale) => inDateRange(sale.soldAt, range));
}

export function exportTicketSalesForBooks(
  ticketSales: TicketSale[],
  range: [Date | null, Date | null],
): void {
  const filtered = filterTicketSalesForBooks(ticketSales, range);
  const lines: Record<string, string | number>[] = [];

  for (const sale of filtered) {
    const saleLines = sale.tickets || [];
    const eventTitle = sale.eventTitle || 'Unknown event';
    const currency = normalizeCurrency(sale.currency);
    const yearFlag = isYearBoundaryCrossing(sale) ? 'yes' : 'no';

    if (saleLines.length === 0) {
      lines.push({
        'Sale date': formatDateTimeIso(sale.createdAt),
        'Ticket number': sale.ticketNumber,
        Event: eventTitle,
        'Event date': sale.eventDate
          ? formatIsoDate(new Date(sale.eventDate))
          : '',
        Currency: currency,
        Tier: sale.ticketTier || '',
        Quantity: 0,
        'Line net': sale.ticketTotals?.subtotal ?? 0,
        'VAT rate %': '',
        'VAT amount': sale.ticketTotals?.vat ?? 0,
        'Line gross': sale.ticketTotals?.total ?? 0,
        'Ticket status': sale.status,
        'Payment status': sale.paymentStatus,
        'Year boundary': yearFlag,
        'Stripe fee': sale.stripeFee ?? '',
        'Transaction ID': sale.transactionId || '',
      });
      continue;
    }

    saleLines.forEach((line, lineIndex) => {
      const qty = line.quantity || 0;
      const vatRate = line.vatRate ?? '';
      const lineNet =
        line.unitNet != null
          ? roundMoney((line.unitNet || 0) * qty)
          : line.lineTotal && line.vatAmount != null
            ? roundMoney(line.lineTotal - line.vatAmount)
            : '';
      const vatAmount = line.vatAmount ?? '';
      const lineGross = line.lineTotal ?? '';

      lines.push({
        'Sale date': formatDateTimeIso(sale.createdAt),
        'Ticket number': sale.ticketNumber,
        Event: eventTitle,
        'Event date': sale.eventDate
          ? formatIsoDate(new Date(sale.eventDate))
          : '',
        Currency: currency,
        Tier: line.ticketName || sale.ticketTier || '',
        Quantity: qty,
        'Line net': lineNet,
        'VAT rate %': vatRate,
        'VAT amount': vatAmount,
        'Line gross': lineGross,
        'Ticket status': sale.status,
        'Payment status': sale.paymentStatus,
        'Year boundary': yearFlag,
        'Stripe fee': lineIndex === 0 ? (sale.stripeFee ?? '') : '',
        'Transaction ID': sale.transactionId || '',
      });
    });
  }

  const vatBuckets = new Map<
    number,
    { net: number; vat: number; gross: number }
  >();
  let totalStripeFees = 0;
  let refundedGross = 0;
  const countedFeeSales = new Set<string>();

  for (const sale of filtered) {
    const isRefunded =
      sale.status === 'refunded' || sale.paymentStatus === 'refunded';
    if (isRefunded) {
      refundedGross += sale.ticketTotals?.total ?? 0;
    }
    if (typeof sale.stripeFee === 'number' && !countedFeeSales.has(sale.id)) {
      totalStripeFees += sale.stripeFee;
      countedFeeSales.add(sale.id);
    }

    for (const line of sale.tickets || []) {
      const rate = line.vatRate ?? 0;
      const gross = line.lineTotal || 0;
      const vat = line.vatAmount || 0;
      const net =
        line.unitNet != null
          ? (line.unitNet || 0) * (line.quantity || 0)
          : gross - vat;
      const bucket = vatBuckets.get(rate) || { net: 0, vat: 0, gross: 0 };
      bucket.net += net;
      bucket.vat += vat;
      bucket.gross += gross;
      vatBuckets.set(rate, bucket);
    }
  }

  const summaryRows: Record<string, string | number>[] = [
    { Metric: 'Order count', Value: filtered.length },
    { Metric: 'Line count', Value: lines.length },
    {
      Metric: 'Note',
      Value:
        'Sale date used — refund deducted in a later Stripe payout may not appear in a later range until refund date is stored.',
    },
  ];

  for (const [rate, bucket] of [...vatBuckets.entries()].sort(
    (a, b) => a[0] - b[0],
  )) {
    summaryRows.push(
      { Metric: `VAT ${rate}% net`, Value: roundMoney(bucket.net) },
      { Metric: `VAT ${rate}% VAT`, Value: roundMoney(bucket.vat) },
      { Metric: `VAT ${rate}% gross`, Value: roundMoney(bucket.gross) },
    );
  }

  summaryRows.push(
    {
      Metric: 'Stripe fees (unique per order)',
      Value: roundMoney(totalStripeFees),
    },
    { Metric: 'Refunded orders gross', Value: roundMoney(refundedGross) },
    {
      Metric: 'Year-boundary orders',
      Value: filtered.filter(isYearBoundaryCrossing).length,
    },
  );

  const rangeLabel =
    range[0] && range[1]
      ? `${formatIsoDate(range[0])}_${formatIsoDate(range[1])}`
      : 'all';
  const filename = `Bookkeeping_Tickets_${rangeLabel}.xlsx`;

  downloadWorkbook(filename, [
    { name: 'Lines', rows: lines },
    { name: 'Summary', rows: summaryRows },
  ]);
}

export function exportLabelMerchForBooks(
  sales: Sale[],
  range: [Date | null, Date | null],
): void {
  const filtered = filterSalesForBooks(sales, range);

  const byPos: Record<string, Record<string, string | number>[]> = {};
  for (const pos of POINTS_OF_SALE) {
    byPos[pos] = [];
  }

  const summaryByPos: Record<
    string,
    {
      count: number;
      subtotal: number;
      sellerTax: number;
      marketplaceTax: number;
      fees: number;
      received: number;
    }
  > = {};

  for (const pos of POINTS_OF_SALE) {
    summaryByPos[pos] = {
      count: 0,
      subtotal: 0,
      sellerTax: 0,
      marketplaceTax: 0,
      fees: 0,
      received: 0,
    };
  }

  const ensurePos = (pos: string) => {
    if (!byPos[pos]) {
      byPos[pos] = [];
      summaryByPos[pos] = {
        count: 0,
        subtotal: 0,
        sellerTax: 0,
        marketplaceTax: 0,
        fees: 0,
        received: 0,
      };
    }
  };

  for (const sale of filtered) {
    const key = sale.pointOfSale || 'unknown';
    ensurePos(key);

    const row = {
      'Sold at': formatDateTimeIso(sale.soldAt),
      Type: sale.type,
      Item: sale.itemName || '',
      Artist: sale.artist || '',
      Currency: sale.currency || 'EUR',
      Subtotal: sale.subTotal ?? '',
      'Tax rate %': sale.taxRate ?? '',
      'Seller tax': sale.sellerTax ?? '',
      'Marketplace tax': sale.marketplaceTax ?? '',
      Shipping: sale.shipping ?? '',
      'Platform fee': sale.transactionFee ?? '',
      'Amount received': sale.itemTotal ?? '',
    };

    byPos[key].push(row);

    const s = summaryByPos[key];
    s.count += 1;
    s.subtotal += sale.subTotal || 0;
    s.sellerTax += sale.sellerTax || 0;
    s.marketplaceTax += sale.marketplaceTax || 0;
    s.fees += sale.transactionFee || 0;
    s.received += sale.itemTotal || 0;
  }

  const allChannels = [
    ...new Set([...POINTS_OF_SALE, ...Object.keys(byPos)]),
  ].filter((p) => byPos[p]?.length);

  const summaryRows = allChannels.map((pos) => ({
    Channel: pos,
    Count: summaryByPos[pos]?.count ?? 0,
    Subtotal: roundMoney(summaryByPos[pos]?.subtotal ?? 0),
    'Seller tax (yours)': roundMoney(summaryByPos[pos]?.sellerTax ?? 0),
    'Marketplace tax (not yours)': roundMoney(
      summaryByPos[pos]?.marketplaceTax ?? 0,
    ),
    Fees: roundMoney(summaryByPos[pos]?.fees ?? 0),
    Received: roundMoney(summaryByPos[pos]?.received ?? 0),
  }));

  const sheets = allChannels.map((pos) => ({
    name: pos,
    rows: byPos[pos],
  }));
  sheets.push({ name: 'Summary', rows: summaryRows });

  const rangeLabel =
    range[0] && range[1]
      ? `${formatIsoDate(range[0])}_${formatIsoDate(range[1])}`
      : 'all';
  downloadWorkbook(`Bookkeeping_LabelMerch_${rangeLabel}.xlsx`, sheets);
}

export function exportStockSnapshot(merch: Merch[], releases: Release[]): void {
  const exportedAt = new Date().toISOString();
  const rows: Record<string, string | number>[] = [
    ...merch.map((item) => ({
      Type: 'merch',
      Name: item.title,
      'Item type': item.itemType,
      Quantity:
        item.stockQuantity === null || item.stockQuantity === undefined
          ? 'unlimited'
          : item.stockQuantity,
    })),
    ...releases.map((item) => ({
      Type: item.isDigital ? 'digital release' : 'release',
      Name: item.title,
      'Item type': item.isDigital ? 'digital' : 'physical',
      Quantity:
        item.stockQuantity === null || item.stockQuantity === undefined
          ? 'unlimited'
          : item.stockQuantity,
    })),
  ];

  const summary: Record<string, string | number>[] = [
    { Metric: 'Exported at', Value: exportedAt },
    { Metric: 'Merch SKUs', Value: merch.length },
    { Metric: 'Release SKUs', Value: releases.length },
    {
      Metric: 'Note',
      Value: 'Quantity only — no cost price in CMS; value in sevdesk.',
    },
  ];

  const dateStr = exportedAt.slice(0, 10);
  downloadWorkbook(`Bookkeeping_Stock_${dateStr}.xlsx`, [
    { name: 'Stock', rows },
    { name: 'Summary', rows: summary },
  ]);
}

export function listYearBoundarySales(
  ticketSales: TicketSale[],
  range: [Date | null, Date | null],
): TicketSale[] {
  return filterTicketSalesForBooks(ticketSales, range).filter(
    isYearBoundaryCrossing,
  );
}
