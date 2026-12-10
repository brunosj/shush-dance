import type { Payload } from 'payload';

import { formatPayloadAnswerSetsForDisplay } from '../../utilities/buyerQuestions';
import {
  type CheckoutCurrency,
  formatMoneyAmount,
  normalizeCurrency,
} from '../../utilities/currency';
import { ticketQrFollowupHtml } from '../emails/ticketConfirmation';
import type { Event, TicketSale } from '../payload-types';
import { fetchEventFooterHtml } from '../utils/ticketEmailFooter';
import {
  finalizeTicketSaleForDoor,
  recordQrEmailSent,
  ticketQrEmail,
} from './ticketDoor';

export type QrFollowupCounts = {
  paidSales: number;
  readyToSend: number;
  alreadySent: number;
  needsDoorCodes: number;
};

async function paidSalesForEvent(
  payload: Payload,
  eventId: string,
): Promise<TicketSale[]> {
  const result = await payload.find({
    collection: 'ticket-sales',
    where: {
      and: [
        { event: { equals: eventId } },
        { paymentStatus: { equals: 'paid' } },
        { status: { not_in: ['cancelled', 'refunded'] } },
      ],
    },
    limit: 10000,
    depth: 0,
    overrideAccess: true,
  });
  return result.docs as TicketSale[];
}

function saleHasAdmissions(sale: TicketSale): boolean {
  return Boolean(
    sale.admissions?.some((row) => typeof row.token === 'string' && row.token),
  );
}

export async function countQrFollowupEligible(
  payload: Payload,
  eventId: string,
): Promise<QrFollowupCounts> {
  const sales = await paidSalesForEvent(payload, eventId);
  let readyToSend = 0;
  let alreadySent = 0;
  let needsDoorCodes = 0;
  for (const sale of sales) {
    if (sale.qrEmailSent) {
      alreadySent += 1;
      continue;
    }
    if (saleHasAdmissions(sale)) readyToSend += 1;
    else needsDoorCodes += 1;
  }
  return {
    paidSales: sales.length,
    readyToSend,
    alreadySent,
    needsDoorCodes,
  };
}

export async function syncEventDoorList(
  payload: Payload,
  eventId: string,
): Promise<{ synced: number }> {
  const sales = await paidSalesForEvent(payload, eventId);
  let synced = 0;
  for (const sale of sales) {
    await finalizeTicketSaleForDoor(payload, String(sale.id));
    synced += 1;
  }
  return { synced };
}

function saleCurrency(sale: TicketSale): CheckoutCurrency {
  return normalizeCurrency(sale.currency);
}

function buildLinesAndReceipt(sale: TicketSale, currency: CheckoutCurrency) {
  const lines = (sale.tickets || []).map((line) => ({
    name: line.ticketName || 'Ticket',
    quantity: line.quantity || 1,
    total: formatMoneyAmount(line.lineTotal || 0, currency),
    detail: formatPayloadAnswerSetsForDisplay(line.answerSets) || undefined,
  }));
  const totals = sale.ticketTotals;
  const receipt = {
    ticketNumber: sale.ticketNumber,
    customerName: `${sale.firstName || ''} ${sale.lastName || ''}`.trim(),
    email: String(sale.customerEmail || ''),
    subtotal: formatMoneyAmount(totals?.subtotal ?? 0, currency),
    vat: formatMoneyAmount(totals?.vat ?? 0, currency),
    total: formatMoneyAmount(totals?.total ?? 0, currency),
    paymentMethod: sale.paymentMethod || 'stripe',
    transactionId: sale.transactionId || '',
  };
  return { lines, receipt };
}

async function loadSale(
  payload: Payload,
  saleId: string,
): Promise<TicketSale | null> {
  try {
    return (await payload.findByID({
      collection: 'ticket-sales',
      id: saleId,
      depth: 0,
      overrideAccess: true,
    })) as TicketSale;
  } catch {
    return null;
  }
}

export async function sendQrFollowupForSale(
  payload: Payload,
  sale: TicketSale,
  event: Event,
  options?: { to?: string; firstName?: string; test?: boolean },
): Promise<void> {
  let current = sale;
  if (!saleHasAdmissions(current)) {
    await finalizeTicketSaleForDoor(payload, String(current.id));
    const refreshed = await loadSale(payload, String(current.id));
    if (!refreshed || !saleHasAdmissions(refreshed)) {
      throw new Error('No door codes on this sale yet');
    }
    current = refreshed;
  }

  const currency = saleCurrency(current);
  const { lines, receipt } = buildLinesAndReceipt(current, currency);
  const door = await ticketQrEmail(current.admissions);
  const eventFooterHtml = await fetchEventFooterHtml(
    { payload },
    String(event.id),
  );

  const html = await ticketQrFollowupHtml({
    firstName: options?.firstName || current.firstName || 'friend',
    eventTitle: event.title,
    eventDate: event.date,
    eventLocation: event.location,
    lines,
    receipt,
    passes: door.passes,
    eventFooterHtml,
  });

  const to = (options?.to || current.customerEmail || '').trim();
  if (!to) throw new Error('No recipient email');

  const subjectPrefix = options?.test ? '[Test] ' : '';
  await payload.sendEmail({
    to,
    from: `SHUSH <${process.env.SMTP_USER}>`,
    replyTo: 'SHUSH <hello@shush.dance>',
    subject: `${subjectPrefix}Your door code for ${event.title}`,
    html,
    attachments: door.attachments,
  } as Parameters<Payload['sendEmail']>[0]);

  if (!options?.test) {
    await recordQrEmailSent(payload, String(current.id));
  }
}

export async function sendEventQrFollowupTest(
  payload: Payload,
  eventId: string,
  adminEmail: string,
  adminFirstName: string,
): Promise<void> {
  const event = (await payload.findByID({
    collection: 'events',
    id: eventId,
    depth: 0,
    overrideAccess: true,
  })) as Event;
  if (!event.doorQrCheckIn) {
    throw new Error('Turn on QR door check-in for this event first');
  }

  const sales = await paidSalesForEvent(payload, eventId);
  if (!sales.length) {
    throw new Error('No paid ticket sales for this event');
  }

  await sendQrFollowupForSale(payload, sales[0], event, {
    to: adminEmail,
    firstName: adminFirstName,
    test: true,
  });
}

export async function processEventQrFollowupSend(
  payload: Payload,
  eventId: string,
): Promise<void> {
  const event = (await payload.findByID({
    collection: 'events',
    id: eventId,
    depth: 0,
    overrideAccess: true,
  })) as Event;
  if (!event.doorQrCheckIn) {
    throw new Error('Turn on QR door check-in for this event first');
  }

  const sales = await paidSalesForEvent(payload, eventId);

  await payload.update({
    collection: 'events',
    id: eventId,
    data: {
      qrFollowupSendStatus: 'sending',
      qrFollowupSentCount: 0,
      qrFollowupFailedCount: 0,
      qrFollowupSkippedCount: 0,
    },
    overrideAccess: true,
  });

  let sentCount = 0;
  let failedCount = 0;
  let skippedCount = 0;

  for (const sale of sales) {
    if (sale.qrEmailSent) {
      skippedCount += 1;
      continue;
    }

    try {
      await sendQrFollowupForSale(payload, sale, event);
      sentCount += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('No door codes')) {
        skippedCount += 1;
      } else {
        failedCount += 1;
        console.error(
          `[qr-followup] failed for sale ${sale.ticketNumber}:`,
          error,
        );
      }
    }

    await payload.update({
      collection: 'events',
      id: eventId,
      data: {
        qrFollowupSentCount: sentCount,
        qrFollowupFailedCount: failedCount,
        qrFollowupSkippedCount: skippedCount,
      },
      overrideAccess: true,
    });
  }

  await payload.update({
    collection: 'events',
    id: eventId,
    data: {
      qrFollowupSendStatus: 'sent',
      qrFollowupSentCount: sentCount,
      qrFollowupFailedCount: failedCount,
      qrFollowupSkippedCount: skippedCount,
      qrFollowupCompletedAt: new Date().toISOString(),
    },
    overrideAccess: true,
  });
}
