import type { Endpoint } from 'payload';
import Stripe from 'stripe';

import {
  type CheckoutCurrency,
  fromStripeCurrency,
  normalizeCurrency,
} from '../../utilities/currency';
import { splitGrossIntoNetAndVatCents } from '../../utilities/tax';
import {
  buildStripeEventLookups as buildCheckoutEventLookups,
  importPaidCheckoutSession,
} from '../utils/importPaidCheckoutSession';

let stripeInstance: Stripe | null = null;
const getStripe = (): Stripe => {
  if (!stripeInstance) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      maxNetworkRetries: 2,
      timeout: 20000,
    });
  }
  return stripeInstance;
};

type PriceEventInfo = {
  eventId: string;
  tierName: string;
  eventDate: string | null;
  eventLocation: string | null;
  eventTitle: string | null;
};

function parseUnixSeconds(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const s = String(value).trim();
  if (/^\d{10,13}$/.test(s)) {
    const n = parseInt(s, 10);
    return s.length === 13 ? Math.floor(n / 1000) : n;
  }
  const d = new Date(s);
  const t = d.getTime();
  return Number.isNaN(t) ? null : Math.floor(t / 1000);
}

function splitCustomerName(name: string | null | undefined): {
  firstName: string;
  lastName: string;
} {
  if (!name?.trim()) return { firstName: 'Customer', lastName: '-' };
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0], lastName: '-' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

type StripeEventLookups = {
  priceIdToInfo: Map<string, PriceEventInfo>;
  productIdToInfo: Map<string, PriceEventInfo>;
  catalogKeyToInfo: Map<string, PriceEventInfo>;
  eventIdToInfo: Map<string, PriceEventInfo>;
  /** eventId → normalized tier label → tier-specific row (for Stripe cms_tier_name matching). */
  tiersByEventAndLabel: Map<string, Map<string, PriceEventInfo>>;
};

/** Register a CMS-stored Stripe id (price_… / prod_…) for Checkout line matching. */
function registerStripeCatalogId(
  raw: string | null | undefined,
  info: PriceEventInfo,
  lookups: Pick<StripeEventLookups, 'priceIdToInfo' | 'productIdToInfo'>,
): void {
  const id = typeof raw === 'string' ? raw.trim() : '';
  if (!id) return;
  if (id.startsWith('price_') && !lookups.priceIdToInfo.has(id)) {
    lookups.priceIdToInfo.set(id, info);
  }
  if (id.startsWith('prod_') && !lookups.productIdToInfo.has(id)) {
    lookups.productIdToInfo.set(id, info);
  }
}

function normalizeTierLabel(label: string): string {
  return label.trim().toLowerCase().replace(/\s+/g, ' ');
}

function infoFromEventDoc(ev: any, tierName?: string): PriceEventInfo {
  const tiers = ev.ticketTiers;
  const firstTier = Array.isArray(tiers) && tiers.length > 0 ? tiers[0] : null;
  return {
    eventId: String(ev.id),
    tierName:
      tierName ||
      (typeof firstTier?.tierName === 'string' ? firstTier.tierName : null) ||
      'Ticket',
    eventDate: ev.date ?? null,
    eventLocation: ev.location ?? null,
    eventTitle: ev.title ?? null,
  };
}

async function buildStripeEventLookups(
  payload: any,
): Promise<StripeEventLookups> {
  const priceIdToInfo = new Map<string, PriceEventInfo>();
  const productIdToInfo = new Map<string, PriceEventInfo>();
  const catalogKeyToInfo = new Map<string, PriceEventInfo>();
  const eventIdToInfo = new Map<string, PriceEventInfo>();
  const tiersByEventAndLabel = new Map<string, Map<string, PriceEventInfo>>();
  const idLookups = { priceIdToInfo, productIdToInfo };

  const res = await payload.find({
    collection: 'events',
    limit: 300,
    depth: 0,
  });

  for (const ev of res.docs || []) {
    const idStr = String(ev.id);
    eventIdToInfo.set(idStr, infoFromEventDoc(ev));

    const catalogRaw =
      typeof ev.stripeCatalogMatchKey === 'string'
        ? ev.stripeCatalogMatchKey.trim()
        : '';
    const matchKey = catalogRaw.toLowerCase();
    if (matchKey && !catalogKeyToInfo.has(matchKey)) {
      catalogKeyToInfo.set(matchKey, infoFromEventDoc(ev));
    }
    // Also accept a Price/Product ID pasted into the catalog-match field by mistake.
    registerStripeCatalogId(catalogRaw, infoFromEventDoc(ev), idLookups);

    const tiers = ev.ticketTiers;
    if (!Array.isArray(tiers)) continue;

    if (!tiersByEventAndLabel.has(idStr)) {
      tiersByEventAndLabel.set(idStr, new Map());
    }
    const tierLabelMap = tiersByEventAndLabel.get(idStr)!;

    for (const tier of tiers) {
      const tname =
        typeof tier?.tierName === 'string' ? tier.tierName.trim() : '';
      if (tname) {
        const nk = normalizeTierLabel(tname);
        if (!tierLabelMap.has(nk)) {
          tierLabelMap.set(nk, infoFromEventDoc(ev, tier.tierName));
        }
      }

      registerStripeCatalogId(
        tier?.stripePriceId,
        infoFromEventDoc(ev, tier.tierName || undefined),
        idLookups,
      );
    }
  }

  return {
    priceIdToInfo,
    productIdToInfo,
    catalogKeyToInfo,
    eventIdToInfo,
    tiersByEventAndLabel,
  };
}

function isLiveStripeProduct(
  p: Stripe.Product | Stripe.DeletedProduct | null,
): p is Stripe.Product {
  return (
    !!p &&
    typeof p === 'object' &&
    !('deleted' in p && (p as Stripe.DeletedProduct).deleted)
  );
}

/** Stripe Price/Product metadata + CMS tier price IDs → event. */
function resolveEventForLine(
  price: Stripe.Price,
  product: Stripe.Product | Stripe.DeletedProduct | null,
  lookups: StripeEventLookups,
): PriceEventInfo | undefined {
  const fromPriceMeta =
    price.metadata?.payload_event_id || price.metadata?.event_id;
  const pidTrim = typeof fromPriceMeta === 'string' ? fromPriceMeta.trim() : '';
  if (pidTrim && lookups.eventIdToInfo.has(pidTrim)) {
    return lookups.eventIdToInfo.get(pidTrim);
  }

  if (isLiveStripeProduct(product)) {
    const fromProductMeta =
      product.metadata?.payload_event_id || product.metadata?.event_id;
    const pmTrim =
      typeof fromProductMeta === 'string' ? fromProductMeta.trim() : '';
    if (pmTrim && lookups.eventIdToInfo.has(pmTrim)) {
      return lookups.eventIdToInfo.get(pmTrim);
    }
  }

  const byPriceId = lookups.priceIdToInfo.get(price.id);
  if (byPriceId) return byPriceId;

  const productId = isLiveStripeProduct(product)
    ? product.id
    : typeof price.product === 'string'
      ? price.product
      : null;
  if (productId) {
    const byProductId = lookups.productIdToInfo.get(productId);
    if (byProductId) return byProductId;
  }

  const ckRaw =
    price.metadata?.cms_event_key ||
    price.metadata?.cms_catalog_key ||
    (isLiveStripeProduct(product) &&
      (product.metadata?.cms_event_key || product.metadata?.cms_catalog_key));
  const ck = typeof ckRaw === 'string' ? ckRaw.trim().toLowerCase() : '';
  if (ck && lookups.catalogKeyToInfo.has(ck)) {
    return lookups.catalogKeyToInfo.get(ck);
  }

  return undefined;
}

function readStripeTierMetadataLabel(
  price: Stripe.Price,
  product: Stripe.Product | Stripe.DeletedProduct | null,
): string | undefined {
  const p =
    price.metadata?.cms_tier_name ||
    price.metadata?.cmsTierName ||
    price.metadata?.tier_name;
  if (typeof p === 'string' && p.trim()) return p.trim();
  if (isLiveStripeProduct(product)) {
    const pr =
      product.metadata?.cms_tier_name ||
      product.metadata?.cmsTierName ||
      product.metadata?.tier_name;
    if (typeof pr === 'string' && pr.trim()) return pr.trim();
  }
  return undefined;
}

/** After event is known (price id, catalog key, etc.), pick the CMS tier row that matches Stripe tier metadata. */
function refineLineEventInfo(
  base: PriceEventInfo | undefined,
  stripeTierLabel: string | undefined,
  lookups: StripeEventLookups,
): PriceEventInfo | undefined {
  if (!base?.eventId || !stripeTierLabel?.trim()) return base;
  const inner = lookups.tiersByEventAndLabel.get(base.eventId);
  if (!inner) return base;
  const hit = inner.get(normalizeTierLabel(stripeTierLabel));
  return hit || base;
}

function _resolveEventForLineRefined(
  price: Stripe.Price,
  product: Stripe.Product | Stripe.DeletedProduct | null,
  lookups: StripeEventLookups,
): PriceEventInfo | undefined {
  const base = resolveEventForLine(price, product, lookups);
  const label = readStripeTierMetadataLabel(price, product);
  return refineLineEventInfo(base, label, lookups);
}

async function _listAllLineItems(
  stripe: Stripe,
  sessionId: string,
): Promise<Stripe.LineItem[]> {
  const items: Stripe.LineItem[] = [];
  let starting_after: string | undefined;
  for (;;) {
    const page = await stripe.checkout.sessions.listLineItems(sessionId, {
      limit: 100,
      starting_after,
      expand: ['data.price.product'],
    });
    items.push(...page.data);
    if (!page.has_more || page.data.length === 0) break;
    starting_after = page.data[page.data.length - 1].id;
  }
  return items;
}

/** Stripe often returns `price` as a string id even when expand is requested — resolve to full Price. */
async function _resolvePriceForLineItem(
  stripe: Stripe,
  li: Stripe.LineItem,
): Promise<Stripe.Price | null> {
  const p = li.price as unknown;
  if (typeof p === 'string' && p.startsWith('price_')) {
    const retrieved = await stripe.prices.retrieve(p, {
      expand: ['product'],
    });
    const r = retrieved as unknown as { deleted?: boolean };
    if (r.deleted) return null;
    return retrieved as Stripe.Price;
  }
  if (typeof p === 'object' && p !== null) {
    const po = p as Stripe.Price & { deleted?: boolean };
    if (po.deleted) return null;
    if (po.id?.startsWith('price_')) return po;
  }
  return null;
}

function sessionCustomerEmail(session: Stripe.Checkout.Session): string {
  const a = session.customer_details?.email?.trim();
  if (a) return a;
  const b = session.customer_email?.trim();
  if (b) return b;
  return '';
}

function paymentIntentIdFromSession(
  session: Stripe.Checkout.Session,
): string | null {
  const ref = session.payment_intent;
  if (typeof ref === 'string') return ref;
  return ref?.id || null;
}

/** Klarna and some wallets omit session email — resolve via Customer or PaymentIntent. */
async function _checkoutSessionBuyerEmail(
  stripe: Stripe,
  session: Stripe.Checkout.Session,
): Promise<string> {
  let e = sessionCustomerEmail(session);
  if (e) return e;

  const cust = session.customer;
  if (typeof cust === 'string') {
    try {
      const c = await stripe.customers.retrieve(cust);
      const r = c as unknown as { deleted?: boolean; email?: string | null };
      if (!r.deleted && r.email?.trim()) return r.email.trim();
    } catch {
      // ignore
    }
  }

  const piId = paymentIntentIdFromSession(session);
  if (piId) {
    try {
      const pi = await stripe.paymentIntents.retrieve(piId, {
        expand: ['latest_charge'],
      });
      if (pi.receipt_email?.trim()) return pi.receipt_email.trim();
      const meta =
        pi.metadata?.customer_email?.trim() || pi.metadata?.email?.trim() || '';
      if (meta) return meta;
      const lc = pi.latest_charge;
      if (typeof lc === 'object' && lc && 'billing_details' in lc) {
        const em = (lc as Stripe.Charge).billing_details?.email?.trim();
        if (em) return em;
      }
    } catch {
      // ignore
    }
  }

  return '';
}

function getOrderDataRawString(
  metadata: Stripe.Metadata | null | undefined,
): string | null {
  if (!metadata) return null;
  let s = '';
  if (metadata.orderData) s = String(metadata.orderData);
  else if (metadata.orderDataChunks) {
    const n = parseInt(String(metadata.orderDataChunks), 10);
    if (!Number.isFinite(n) || n < 1) return null;
    for (let i = 0; i < n; i++) {
      s += metadata[`orderData_${i}`] ?? '';
    }
  } else {
    return null;
  }
  const t = s.trim();
  return t.length ? t : null;
}

function parseOrderDataTicketItems(raw: string): {
  orderData: Record<string, any>;
  ticketItems: any[];
} | null {
  const orderData = JSON.parse(raw) as Record<string, any>;
  const cartItems = Array.isArray(orderData.cartItems)
    ? orderData.cartItems
    : [];
  const ticketItems = cartItems.filter(
    (item: any) =>
      item.type === 'ticket' ||
      (item.metadata && item.metadata.type === 'ticket') ||
      (item.metadata && item.metadata.itemType === 'ticket'),
  );
  if (ticketItems.length === 0) return null;
  return { orderData, ticketItems };
}

function paymentMethodTypeFromPi(pi: Stripe.PaymentIntent): string | null {
  const pm = pi.payment_method;
  if (typeof pm === 'string') return null;
  if (!pm || typeof pm !== 'object') return null;
  const p = pm as Stripe.PaymentMethod & { deleted?: boolean };
  if (p.deleted) return null;
  return p.type || null;
}

async function createTicketSaleFromOrderDataPi(
  payload: any,
  pi: Stripe.PaymentIntent,
  parsed: { orderData: Record<string, any>; ticketItems: any[] },
  stripe: Stripe,
): Promise<void> {
  const { orderData, ticketItems } = parsed;
  let pmType = 'unknown';
  try {
    const pmId =
      typeof pi.payment_method === 'string'
        ? pi.payment_method
        : pi.payment_method &&
            typeof pi.payment_method === 'object' &&
            'id' in pi.payment_method
          ? (pi.payment_method as Stripe.PaymentMethod).id
          : null;
    if (pmId) {
      const pm = await stripe.paymentMethods.retrieve(pmId);
      pmType = pm.type;
    }
  } catch {
    // ignore
  }
  const detectedPaymentMethod = pmType === 'paypal' ? 'paypal' : 'stripe';
  const cd = orderData.customerData || {};
  const groups = new Map<string, any[]>();
  for (const item of ticketItems) {
    const eventId = String(
      item.eventId || item.metadata?.eventId || orderData.eventId || '',
    ).trim();
    if (!eventId) continue;
    groups.set(eventId, [...(groups.get(eventId) || []), item]);
  }

  for (const [eventId, eventTickets] of groups) {
    const existing = await payload.find({
      collection: 'ticket-sales',
      where: {
        and: [
          { transactionId: { equals: pi.id } },
          { event: { equals: eventId } },
        ],
      },
      limit: 1,
      depth: 0,
    });
    if (existing.docs?.length) continue;

    const firstTicket = eventTickets[0];
    const eventMetadata = firstTicket?.metadata || {};
    const ticketGross =
      eventTickets.reduce(
        (sum: number, item: any) => sum + (item.lineTotal || 0),
        0,
      ) / 100;
    const ticketTax = eventTickets.reduce(
      (totals: { netCents: number; vatCents: number }, item: any) => {
        const vatRate =
          typeof item.vatRate === 'number'
            ? item.vatRate
            : typeof item.metadata?.vatRate === 'number'
              ? item.metadata.vatRate
              : 0;
        const split = splitGrossIntoNetAndVatCents(
          Number(item.lineTotal) || 0,
          vatRate,
        );
        totals.netCents += split.netCents;
        totals.vatCents += split.vatCents;
        return totals;
      },
      { netCents: 0, vatCents: 0 },
    );

    const saleCurrency: CheckoutCurrency = orderData.currency
      ? normalizeCurrency(orderData.currency)
      : fromStripeCurrency(pi.currency);

    const created = await payload.create({
      collection: 'ticket-sales',
      data: {
        ticketNumber: `TICKET-${pi.id}-${eventId}`,
        status: 'active',
        event: eventId,
        ticketTier:
          eventTickets.map((item: any) => item.name).join(', ') ||
          'General Admission',
        paymentMethod: detectedPaymentMethod,
        paymentStatus: 'paid',
        transactionId: pi.id,
        currency: saleCurrency,
        customerEmail: cd.email,
        customerPhone: cd.phone || '',
        firstName: cd.firstName,
        lastName: cd.lastName,
        tickets: eventTickets.map((item: any) => {
          const priceIdFromCart =
            typeof item.id === 'string' && item.id.startsWith('price_')
              ? item.id
              : '';
          const vatRate =
            typeof item.vatRate === 'number'
              ? item.vatRate
              : typeof item.metadata?.vatRate === 'number'
                ? item.metadata.vatRate
                : 0;
          const split = splitGrossIntoNetAndVatCents(
            Number(item.lineTotal) || 0,
            vatRate,
          );
          return {
            cartItemId: item.cartItemId || item.id,
            ticketName: item.name,
            ticketDescription: item.description,
            quantity: item.quantity,
            unitPrice: (item.unitPrice || 0) / 100,
            lineTotal: (item.lineTotal || 0) / 100,
            eventId,
            tierId: item.tierId || item.metadata?.tierId || '',
            vatRate,
            unitNet: split.netCents / 100 / (item.quantity || 1),
            vatAmount: split.vatCents / 100,
            stripePriceId: item.stripePriceId || priceIdFromCart || '',
          };
        }),
        ticketTotals: {
          subtotal: ticketTax.netCents / 100,
          vat: ticketTax.vatCents / 100,
          total: ticketGross,
        },
        eventDate: eventMetadata.eventDate || null,
        eventLocation: eventMetadata.eventLocation || null,
        eventTitle: eventMetadata.eventTitle || firstTicket?.parentItem || null,
        customerNotes: cd.customerNotes || '',
        internalNotes: `Backfilled from PaymentIntent orderData metadata: ${pi.id}.`,
      },
    });
    if (created?.id) {
      const { finalizeTicketSaleForDoor } = await import(
        '../services/ticketDoor'
      );
      await finalizeTicketSaleForDoor(payload, String(created.id));
    }
  }
}

async function createGenericKlarnaTicketSale(
  payload: any,
  pi: Stripe.PaymentIntent,
  eventLookups: StripeEventLookups,
): Promise<void> {
  let email =
    pi.receipt_email?.trim() ||
    pi.metadata?.customer_email?.trim() ||
    pi.metadata?.email?.trim() ||
    '';
  const ch = pi.latest_charge;
  if (!email && typeof ch === 'object' && ch && 'billing_details' in ch) {
    email = (ch as Stripe.Charge).billing_details?.email?.trim() || '';
  }
  if (!email) {
    throw new Error('No customer email on Klarna PaymentIntent');
  }

  let primaryInfo: PriceEventInfo | undefined;
  let primaryEventId: string | null = null;
  const mid = pi.metadata?.payload_event_id || pi.metadata?.event_id;
  if (mid && typeof mid === 'string') {
    primaryInfo = eventLookups.eventIdToInfo.get(mid.trim());
    if (primaryInfo) primaryEventId = primaryInfo.eventId;
  }
  const ckRaw = pi.metadata?.cms_event_key || pi.metadata?.cms_catalog_key;
  const ck = typeof ckRaw === 'string' ? ckRaw.trim().toLowerCase() : '';
  if (!primaryEventId && ck) {
    primaryInfo = eventLookups.catalogKeyToInfo.get(ck);
    if (primaryInfo) primaryEventId = primaryInfo.eventId;
  }

  const cents = pi.amount_received ?? pi.amount ?? 0;
  const total = cents / 100;
  let nameSource = '';
  if (typeof ch === 'object' && ch && 'billing_details' in ch) {
    nameSource = (ch as Stripe.Charge).billing_details?.name?.trim() || '';
  }
  const { firstName, lastName } = splitCustomerName(nameSource || undefined);

  const ticketNumber = `TICKET-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

  const created = await payload.create({
    collection: 'ticket-sales',
    data: {
      ticketNumber,
      status: 'active',
      event: primaryEventId,
      ticketTier: primaryInfo?.tierName || 'Klarna (imported)',
      paymentMethod: 'stripe',
      paymentStatus: 'paid',
      transactionId: pi.id,
      currency: fromStripeCurrency(pi.currency),
      customerEmail: email,
      customerPhone:
        (typeof ch === 'object' && ch && 'billing_details' in ch
          ? (ch as Stripe.Charge).billing_details?.phone
          : '') || '',
      firstName,
      lastName,
      tickets: [
        {
          cartItemId: `klarna_${pi.id}`,
          ticketName: 'Klarna (imported)',
          ticketDescription:
            'Imported from PaymentIntent; tier detail may be generic — verify in Stripe.',
          quantity: 1,
          unitPrice: total,
          lineTotal: total,
          stripePriceId: '',
        },
      ],
      ticketTotals: {
        subtotal: total,
        vat: 0,
        total,
      },
      eventDate: primaryInfo?.eventDate || null,
      eventLocation: primaryInfo?.eventLocation || null,
      eventTitle: primaryInfo?.eventTitle || null,
      customerNotes: '',
      internalNotes: `Backfilled from Klarna PaymentIntent ${pi.id} (no Checkout Session line items in sync). Link event via Stripe metadata payload_event_id / cms_event_key on the PaymentIntent if needed.`,
    },
  });
  if (created?.id) {
    const { finalizeTicketSaleForDoor } = await import(
      '../services/ticketDoor'
    );
    await finalizeTicketSaleForDoor(payload, String(created.id));
  }
}

export const stripeBackfillTicketSalesEndpoint: Endpoint = {
  path: '/sync-stripe-ticket-sales',
  method: 'post',
  handler: async (req) => {
    const apiKey = req.headers.get('x-api-key') || req.searchParams.get('key');
    const expectedKey =
      process.env.STRIPE_TICKET_BACKFILL_KEY || process.env.MONITOR_API_KEY;
    if (!expectedKey || apiKey !== expectedKey) {
      return Response.json(
        {
          ok: false,
          error: 'Unauthorized',
        },
        { status: 401 },
      );
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return Response.json(
        {
          ok: false,
          error: 'STRIPE_SECRET_KEY not configured',
        },
        { status: 500 },
      );
    }

    let body: Record<string, unknown> = {};
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }
    const sinceRaw = body.since ?? req.searchParams.get('since');
    const untilRaw = body.until ?? req.searchParams.get('until');

    const sinceSec = parseUnixSeconds(sinceRaw);
    if (sinceSec === null) {
      return Response.json(
        {
          ok: false,
          error: 'Missing or invalid "since" (ISO date or unix seconds)',
        },
        { status: 400 },
      );
    }

    let untilSec = parseUnixSeconds(untilRaw);
    if (untilSec === null) untilSec = Math.floor(Date.now() / 1000);
    if (untilSec < sinceSec) {
      return Response.json(
        {
          ok: false,
          error: '"until" must be on or after "since"',
        },
        { status: 400 },
      );
    }

    const stripe = getStripe();
    const eventLookups = await buildStripeEventLookups(req.payload);
    const checkoutLookups = await buildCheckoutEventLookups(req.payload);

    const created: string[] = [];
    const skipped: string[] = [];
    const errors: string[] = [];
    let checkoutSessionsListed = 0;

    const stripeKey = process.env.STRIPE_SECRET_KEY || '';
    const stripeKeyMode = stripeKey.startsWith('sk_test_')
      ? 'test'
      : stripeKey.startsWith('sk_live_')
        ? 'live'
        : 'unknown';

    /** Every Checkout Session PI — used to avoid double-importing Klarna PIs. */
    const sessionPaymentIntentIds = new Set<string>();

    let sessionStartingAfter: string | undefined;
    for (;;) {
      const page = await stripe.checkout.sessions.list({
        created: { gte: sinceSec, lte: untilSec },
        status: 'complete',
        limit: 100,
        starting_after: sessionStartingAfter,
      });

      checkoutSessionsListed += page.data.length;

      for (const session of page.data) {
        const piEarly = paymentIntentIdFromSession(session);
        if (piEarly) sessionPaymentIntentIds.add(piEarly);

        const result = await importPaidCheckoutSession(
          req.payload,
          stripe,
          session,
          checkoutLookups,
        );
        if (result.status === 'created') {
          created.push(result.sessionId);
        } else if (result.status === 'skipped') {
          skipped.push(`${result.sessionId} (${result.reason})`);
        } else {
          errors.push(`${result.sessionId}: ${result.error}`);
        }
      }

      if (!page.has_more || page.data.length === 0) break;
      sessionStartingAfter = page.data[page.data.length - 1].id;
    }

    let paymentIntentsListed = 0;
    let piStartingAfter: string | undefined;
    for (;;) {
      const piPage = await stripe.paymentIntents.list({
        created: { gte: sinceSec, lte: untilSec },
        limit: 100,
        starting_after: piStartingAfter,
      });

      paymentIntentsListed += piPage.data.length;

      for (const row of piPage.data) {
        if (row.status !== 'succeeded') continue;

        const fullPi = await stripe.paymentIntents.retrieve(row.id, {
          expand: ['payment_method', 'latest_charge'],
        });

        const rawOrder = getOrderDataRawString(fullPi.metadata);
        if (rawOrder) {
          let parsed: {
            orderData: Record<string, any>;
            ticketItems: any[];
          } | null = null;
          try {
            parsed = parseOrderDataTicketItems(rawOrder);
          } catch (e: any) {
            errors.push(`${row.id}: orderData JSON parse — ${e?.message || e}`);
            continue;
          }
          if (parsed && parsed.ticketItems.length > 0) {
            try {
              await createTicketSaleFromOrderDataPi(
                req.payload,
                fullPi,
                parsed,
                stripe,
              );
              created.push(`pi:${row.id}`);
            } catch (e: any) {
              errors.push(`${row.id}: orderData PI — ${e?.message || e}`);
            }
            continue;
          }
          errors.push(
            `${row.id}: orderData present but no ticket lines in cartItems`,
          );
          continue;
        }

        if (sessionPaymentIntentIds.has(row.id)) continue;

        if (paymentMethodTypeFromPi(fullPi) !== 'klarna') continue;
        const existingPi = await req.payload.find({
          collection: 'ticket-sales',
          where: { transactionId: { equals: row.id } },
          limit: 1,
          depth: 0,
        });
        if (existingPi.docs?.length) continue;

        try {
          await createGenericKlarnaTicketSale(
            req.payload,
            fullPi,
            eventLookups,
          );
          created.push(`klarna:${row.id}`);
        } catch (e: any) {
          errors.push(`${row.id}: klarna PI — ${e?.message || e}`);
        }
      }

      if (!piPage.has_more || piPage.data.length === 0) break;
      piStartingAfter = piPage.data[piPage.data.length - 1].id;
    }

    return Response.json({
      ok: true,
      created: created.length,
      skipped: skipped.length,
      errors: errors.length,
      createdSessionIds: created,
      skippedSessionIds: skipped,
      errorMessages: errors,
      checkoutSessionsListed,
      paymentIntentsListed,
      stripeKeyMode,
      window: {
        sinceUnix: sinceSec,
        untilUnix: untilSec,
        sinceIso: new Date(sinceSec * 1000).toISOString(),
        untilIso: new Date(untilSec * 1000).toISOString(),
      },
    });
  },
};
