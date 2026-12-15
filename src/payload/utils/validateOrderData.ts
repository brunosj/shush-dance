import type { Payload } from 'payload';

import {
  calculateCartShipping,
  type ShippingPrices,
  type ShippingRegion,
} from '../../app/_types/shipping';
import {
  type BuyerAnswerSet,
  normalizeBuyerQuestionDefs,
  parseIncomingBuyerAnswerSets,
  validateBuyerAnswerSetsForTier,
} from '../../utilities/buyerQuestions';
import {
  type CheckoutCurrency,
  DEFAULT_CURRENCY,
  normalizeCurrency,
  toStripeCurrency,
} from '../../utilities/currency';
import {
  findMerchVariantRow,
  merchHasVariants,
  normalizeVariantColor,
  rowHasStock,
  variantDisplayLabel,
  variantRequiresColor,
} from '../../utilities/merchVariants';
import { isValidTshirtSize } from '../../utilities/productVariants';
import {
  buildTicketCartId,
  calculateOrderTotalsFromCartItems,
  type CartItemTaxInput,
  centsToEuros,
  DEFAULT_TICKET_VAT_RATE,
  isLegacyStripeTicketCartId,
  type OrderTotalsBreakdown,
  parseTicketCartId,
  splitGrossIntoNetAndVatCents,
} from '../../utilities/tax';
import { assertTierCapacity } from './ticketTierCapacity';

export type ValidatedCartItem = {
  id: string;
  name: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  type: string;
  metadata: Record<string, unknown>;
  parentItem: string | null;
  productId?: string;
  variant?: string;
  isDigital?: boolean;
  eventId?: string;
  tierId?: string;
  stripePriceId?: string | null;
  vatRate?: number;
  unitNet?: number;
  vatAmount?: number;
  currency?: CheckoutCurrency;
  buyerAnswerSets?: BuyerAnswerSet[];
};

export type ValidatedOrderData = {
  customerData: Record<string, unknown>;
  cartItems: ValidatedCartItem[];
  totals: OrderTotalsBreakdown;
  shippingRegion: ShippingRegion;
  paymentMethod?: string;
  orderNumber?: string;
  /** Display/CMS currency (EUR | GBP). */
  currency: CheckoutCurrency;
  /** Stripe PaymentIntent currency (eur | gbp). */
  stripeCurrency: 'eur' | 'gbp';
};

type IncomingCartItem = {
  id: string;
  name?: string;
  description?: string;
  quantity?: number;
  unitPrice?: number;
  lineTotal?: number;
  type?: string;
  metadata?: Record<string, unknown>;
  parentItem?: string | null;
  tierId?: string;
  stripePriceId?: string | null;
  buyerAnswerSets?: BuyerAnswerSet[];
};

const VALID_SHIPPING_REGIONS: ShippingRegion[] = [
  'germany',
  'eu',
  'restOfWorld',
];
const MAX_ITEM_QUANTITY = 100;

function parseQuantity(value: unknown): number {
  const quantity = Number(value);
  if (
    !Number.isFinite(quantity) ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_ITEM_QUANTITY
  ) {
    throw new Error(
      `Quantity must be a whole number between 1 and ${MAX_ITEM_QUANTITY}`,
    );
  }
  return quantity;
}

function validateCustomerData(
  customerData: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (
    !customerData ||
    typeof customerData.email !== 'string' ||
    !customerData.email.includes('@') ||
    typeof customerData.firstName !== 'string' ||
    !customerData.firstName.trim() ||
    typeof customerData.lastName !== 'string' ||
    !customerData.lastName.trim()
  ) {
    throw new Error('Valid customer name and email are required');
  }
  return customerData;
}

function isTicketItem(item: IncomingCartItem): boolean {
  return (
    item.type === 'ticket' ||
    item.metadata?.type === 'ticket' ||
    item.id.startsWith('ticket-') ||
    isLegacyStripeTicketCartId(item.id)
  );
}

async function resolveTicketFromCms(
  payload: Payload,
  eventId: string,
  tierId: string,
  incomingAccessCode: string | undefined,
  quantityInCart: number,
  soldCache: Map<string, number>,
) {
  const event = await payload.findByID({
    collection: 'events',
    id: eventId,
    depth: 0,
  });

  if (!event?.ticketsAvailable) {
    throw new Error(`Tickets are not available for event ${eventId}`);
  }

  const tiers = Array.isArray(event.ticketTiers) ? event.ticketTiers : [];
  const tier = tiers.find((t: { id?: string }) => t.id === tierId);

  if (!tier) {
    throw new Error(`Ticket tier ${tierId} not found for event ${eventId}`);
  }

  const tierAccessCode =
    typeof tier.accessCode === 'string' ? tier.accessCode.trim() : '';
  if (tier.secretLink) {
    const sent =
      typeof incomingAccessCode === 'string' ? incomingAccessCode.trim() : '';
    if (!tierAccessCode || sent !== tierAccessCode) {
      throw new Error(`Ticket tier "${tier.tierName}" is not available`);
    }
  } else if (!tier.visible) {
    throw new Error(`Ticket tier "${tier.tierName}" is not available`);
  }

  if (tier.strikeThrough) {
    throw new Error(`Ticket tier "${tier.tierName}" is sold out`);
  }

  await assertTierCapacity(payload, {
    eventId,
    tier,
    tierId,
    quantityInCart,
    soldCache,
  });

  const price =
    typeof tier.price === 'number'
      ? tier.price
      : parseFloat(String(tier.price));
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`Ticket tier "${tier.tierName}" has an invalid price`);
  }

  const vatRate =
    typeof tier.vatRate === 'number' ? tier.vatRate : DEFAULT_TICKET_VAT_RATE;
  if (!Number.isFinite(vatRate) || vatRate < 0 || vatRate > 100) {
    throw new Error(`Ticket tier "${tier.tierName}" has an invalid VAT rate`);
  }

  return {
    event,
    tier,
    grossCents: Math.round(price * 100),
    vatRate,
    currency: normalizeCurrency(
      (event as { currency?: string | null }).currency,
    ),
  };
}

export async function validateAndNormalizeOrderData(
  payload: Payload,
  orderData: {
    customerData: Record<string, unknown>;
    cartItems: IncomingCartItem[];
    totals?: Partial<OrderTotalsBreakdown> & {
      subtotal?: number;
      shipping?: number;
      vat?: number;
      total?: number;
    };
    shippingRegion?: string;
    paymentMethod?: string;
    orderNumber?: string;
  },
): Promise<ValidatedOrderData> {
  if (!Array.isArray(orderData.cartItems) || orderData.cartItems.length > 50) {
    throw new Error('Cart must contain between 1 and 50 items');
  }
  const customerData = validateCustomerData(orderData.customerData);
  if (
    !orderData.shippingRegion ||
    !VALID_SHIPPING_REGIONS.includes(orderData.shippingRegion as ShippingRegion)
  ) {
    throw new Error('A valid shipping region is required');
  }
  const shippingRegion = orderData.shippingRegion as ShippingRegion;
  const validatedItems: ValidatedCartItem[] = [];
  const taxInputs: CartItemTaxInput[] = [];
  const ticketCurrencies = new Set<CheckoutCurrency>();
  let hasPhysicalShopItems = false;
  const ticketDemandByKey = new Map<string, number>();
  const tierSoldCache = new Map<string, number>();

  for (const item of orderData.cartItems || []) {
    if (!isTicketItem(item)) continue;
    const eventId =
      (item.metadata?.eventId as string | undefined) ||
      parseTicketCartId(item.id)?.eventId;
    const tierId =
      (item.metadata?.tierId as string | undefined) ||
      (item.tierId as string | undefined) ||
      parseTicketCartId(item.id)?.tierId;
    if (!eventId || !tierId) continue;
    const key = `${eventId}:${tierId}`;
    ticketDemandByKey.set(
      key,
      (ticketDemandByKey.get(key) || 0) + parseQuantity(item.quantity),
    );
  }

  for (const item of orderData.cartItems || []) {
    const quantity = parseQuantity(item.quantity);

    if (isTicketItem(item)) {
      const eventId =
        (item.metadata?.eventId as string | undefined) ||
        parseTicketCartId(item.id)?.eventId;
      const tierId =
        (item.metadata?.tierId as string | undefined) ||
        (item.tierId as string | undefined) ||
        parseTicketCartId(item.id)?.tierId;

      if (!eventId || !tierId) {
        throw new Error(
          'Ticket cart item is missing event/tier identity. Please refresh your cart.',
        );
      }

      const incomingAccessCode =
        typeof item.metadata?.accessCode === 'string'
          ? item.metadata.accessCode
          : undefined;
      const demandKey = `${eventId}:${tierId}`;
      const resolved = await resolveTicketFromCms(
        payload,
        eventId,
        tierId,
        incomingAccessCode,
        ticketDemandByKey.get(demandKey) ?? quantity,
        tierSoldCache,
      );
      ticketCurrencies.add(resolved.currency);
      const lineGrossCents = resolved.grossCents * quantity;
      const { netCents, vatCents } = splitGrossIntoNetAndVatCents(
        lineGrossCents,
        resolved.vatRate,
      );

      const questions = normalizeBuyerQuestionDefs(
        resolved.tier.buyerQuestions,
      );
      const buyerAnswerSets = validateBuyerAnswerSetsForTier(
        questions,
        quantity,
        parseIncomingBuyerAnswerSets(item),
      );

      const cartId = buildTicketCartId(eventId, tierId);
      validatedItems.push({
        id: cartId,
        name: resolved.tier.tierName,
        description: `Ticket for ${resolved.event.title}`,
        quantity,
        unitPrice: resolved.grossCents,
        lineTotal: resolved.grossCents * quantity,
        type: 'ticket',
        metadata: {
          type: 'ticket',
          itemType: 'ticket',
          isDigital: 'true',
          eventId,
          tierId,
          tierName: resolved.tier.tierName,
          vatRate: resolved.vatRate,
          currency: resolved.currency,
          eventTitle: resolved.event.title,
          eventDate: resolved.event.date,
          eventLocation: resolved.event.location,
          stripePriceId: resolved.tier.stripePriceId || null,
          ...(incomingAccessCode ? { accessCode: incomingAccessCode } : {}),
          ...(buyerAnswerSets.length ? { buyerAnswerSets } : {}),
        },
        parentItem: String(resolved.event.title || ''),
        eventId,
        tierId,
        stripePriceId: resolved.tier.stripePriceId || null,
        vatRate: resolved.vatRate,
        unitNet: centsToEuros(netCents) / quantity,
        vatAmount: centsToEuros(vatCents),
        currency: resolved.currency,
        buyerAnswerSets: buyerAnswerSets.length ? buyerAnswerSets : undefined,
      });

      taxInputs.push({
        type: 'ticket',
        grossCents: resolved.grossCents,
        quantity,
        vatRate: resolved.vatRate,
      });
      continue;
    }

    hasPhysicalShopItems = true;
    const itemType = item.type || (item.metadata?.type as string);
    if (itemType !== 'merch' && itemType !== 'release') {
      throw new Error(`Unsupported cart item type "${itemType || 'unknown'}"`);
    }
    const itemId = item.metadata?.itemId;
    if (typeof itemId !== 'string' || !itemId) {
      throw new Error('Cart item is missing its CMS item ID');
    }

    const cmsItem: any = await payload.findByID({
      collection: itemType === 'merch' ? 'merch' : 'releases',
      id: itemId,
      depth: 0,
    });
    const price = Number(cmsItem?.price);
    if (!Number.isFinite(price) || price <= 0) {
      throw new Error(`"${cmsItem?.title || itemId}" is not available`);
    }
    const usesMerchVariants = itemType === 'merch' && merchHasVariants(cmsItem);
    if (!usesMerchVariants) {
      if (
        typeof cmsItem.stockQuantity === 'number' &&
        cmsItem.stockQuantity < quantity
      ) {
        throw new Error(`Not enough stock for "${cmsItem.title}"`);
      }
    }

    const unitPrice = Math.round(price * 100);
    let variant =
      typeof item.metadata?.variant === 'string'
        ? item.metadata.variant.slice(0, 100)
        : '';
    let variantSize =
      typeof item.metadata?.variantSize === 'string'
        ? item.metadata.variantSize.slice(0, 20)
        : '';
    let variantColor =
      typeof item.metadata?.variantColor === 'string'
        ? item.metadata.variantColor.slice(0, 50)
        : '';
    const shippingPrices = cmsItem.shippingPrices || {
      germany: 0,
      germanyAdditional: 0,
      eu: 0,
      euAdditional: 0,
      restOfWorld: 0,
      restOfWorldAdditional: 0,
    };
    const isDigital = cmsItem.isDigital === true;
    const itemTypeForShipping =
      itemType === 'merch' ? cmsItem.itemType || 'other' : 'vinyl';
    if (itemType === 'merch' && cmsItem.itemType === 'clothing') {
      if (usesMerchVariants) {
        const rows = cmsItem.variants as NonNullable<typeof cmsItem.variants>;
        if (!isValidTshirtSize(variantSize)) {
          throw new Error(`Select a valid size for "${cmsItem.title}"`);
        }
        const color = normalizeVariantColor(variantColor);
        if (variantRequiresColor(rows) && !color) {
          throw new Error(`Select a color for "${cmsItem.title}"`);
        }
        const row = findMerchVariantRow(rows, variantSize, color);
        if (!row) {
          throw new Error(
            `That size or color is not available for "${cmsItem.title}"`,
          );
        }
        if (!rowHasStock(row, quantity)) {
          throw new Error(`Not enough stock for "${cmsItem.title}"`);
        }
        variant = variantDisplayLabel(variantSize, color);
        variantColor = color;
      } else if (!isValidTshirtSize(variant)) {
        throw new Error(`Select a valid size for "${cmsItem.title}"`);
      }
    }
    if (variant && (itemType !== 'merch' || cmsItem.itemType !== 'clothing')) {
      throw new Error(`"${cmsItem.title}" does not support variants`);
    }

    validatedItems.push({
      id: item.id,
      name: cmsItem.title,
      description:
        itemType === 'release'
          ? `${cmsItem.catalogNumber || ''} - ${cmsItem.releaseYear || ''}`
          : cmsItem.itemType || '',
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
      type: itemType,
      metadata: {
        type: itemType,
        itemId,
        variant,
        ...(usesMerchVariants
          ? { variantSize, variantColor: variantColor }
          : {}),
        isDigital: String(isDigital),
        itemType: itemTypeForShipping,
        shippingPrices,
      },
      parentItem: null,
      productId: itemId,
      variant,
      isDigital,
    });

    taxInputs.push({
      type: itemType,
      grossCents: unitPrice,
      quantity,
    });
  }

  if (ticketCurrencies.size > 1) {
    throw new Error(
      'Cart mixes ticket currencies. Please checkout EUR and GBP tickets separately.',
    );
  }

  const orderCurrency: CheckoutCurrency =
    ticketCurrencies.size === 1
      ? (ticketCurrencies.values().next().value as CheckoutCurrency)
      : DEFAULT_CURRENCY;

  if (orderCurrency === 'GBP' && hasPhysicalShopItems) {
    throw new Error(
      'GBP ticket carts cannot include merch or releases. Please remove shop items or checkout tickets separately.',
    );
  }

  const shippingData = validatedItems
    .filter((item) => item.type !== 'ticket')
    .map((item) => {
      const metadata = item.metadata || {};
      const shippingPrices = metadata.shippingPrices as ShippingPrices;

      return {
        shippingPrices,
        quantity: item.quantity,
        isDigital: metadata.isDigital === 'true',
        type: item.type,
        itemType: (metadata.itemType as string) || 'other',
      };
    });

  const shippingCostEuros = calculateCartShipping(shippingData, shippingRegion);
  const hasShippableItems = validatedItems.some(
    (item) => item.type !== 'ticket' && !item.isDigital,
  );
  if (
    hasShippableItems &&
    (typeof customerData.street !== 'string' ||
      !customerData.street.trim() ||
      typeof customerData.city !== 'string' ||
      !customerData.city.trim() ||
      typeof customerData.postalCode !== 'string' ||
      !customerData.postalCode.trim() ||
      typeof customerData.country !== 'string' ||
      !customerData.country.trim())
  ) {
    throw new Error('A complete shipping address is required');
  }
  const totals = calculateOrderTotalsFromCartItems(
    taxInputs,
    shippingCostEuros,
    shippingRegion,
  );

  const submittedTotal = Number(orderData.totals?.total);
  if (!Number.isFinite(submittedTotal)) {
    throw new Error('A valid cart total is required');
  }
  if (Math.abs(submittedTotal - totals.total) > 0.02) {
    throw new Error(
      'Cart total is out of date. Please refresh your cart and try again.',
    );
  }

  return {
    customerData,
    cartItems: validatedItems,
    totals,
    shippingRegion,
    paymentMethod: orderData.paymentMethod,
    orderNumber: orderData.orderNumber,
    currency: orderCurrency,
    stripeCurrency: toStripeCurrency(orderCurrency),
  };
}

export function readValidatedOrderDataFromMetadata(
  metadata: Record<string, string>,
): ValidatedOrderData {
  let serialized = metadata.orderData || '';
  if (!serialized && metadata.orderDataChunks) {
    const chunkCount = Number(metadata.orderDataChunks);
    if (!Number.isInteger(chunkCount) || chunkCount < 1 || chunkCount > 100) {
      throw new Error('Invalid order metadata chunk count');
    }
    for (let index = 0; index < chunkCount; index++) {
      serialized += metadata[`orderData_${index}`] || '';
    }
  }
  if (!serialized) {
    throw new Error('No validated order data found in payment metadata');
  }

  const orderData = JSON.parse(serialized) as ValidatedOrderData;
  if (
    !orderData ||
    !Array.isArray(orderData.cartItems) ||
    orderData.cartItems.length === 0 ||
    !Number.isFinite(orderData.totals?.total)
  ) {
    throw new Error('Invalid validated order data in payment metadata');
  }
  const ticketItems = orderData.cartItems.filter(
    (item) => item.type === 'ticket' || item.metadata?.type === 'ticket',
  );
  const physicalItems = orderData.cartItems.filter(
    (item) => item.type !== 'ticket' && item.metadata?.type !== 'ticket',
  );
  const ticketGross =
    ticketItems.reduce((sum, item) => sum + item.lineTotal, 0) / 100;
  orderData.totals = {
    ...orderData.totals,
    merchVat:
      Number(orderData.totals.merchVat) || Number(orderData.totals.vat) || 0,
    shippingVat: Number(orderData.totals.shippingVat) || 0,
    ticketVat: Number(orderData.totals.ticketVat) || 0,
    ticketNet: Number(orderData.totals.ticketNet) || ticketGross,
    ticketGross: Number(orderData.totals.ticketGross) || ticketGross,
    merchNet:
      Number(orderData.totals.merchNet) ||
      physicalItems.reduce((sum, item) => sum + item.lineTotal, 0) / 100,
  };
  orderData.cartItems = orderData.cartItems.map((item) => ({
    ...item,
    eventId:
      item.eventId ||
      (typeof item.metadata?.eventId === 'string'
        ? item.metadata.eventId
        : undefined),
    tierId:
      item.tierId ||
      (typeof item.metadata?.tierId === 'string'
        ? item.metadata.tierId
        : undefined),
    vatRate:
      typeof item.vatRate === 'number'
        ? item.vatRate
        : typeof item.metadata?.vatRate === 'number'
          ? item.metadata.vatRate
          : 0,
    currency: normalizeCurrency(
      item.currency ||
        (typeof item.metadata?.currency === 'string'
          ? item.metadata.currency
          : undefined),
    ),
  }));
  orderData.currency = normalizeCurrency(
    orderData.currency ||
      orderData.cartItems.find((item) => item.currency)?.currency,
  );
  orderData.stripeCurrency = toStripeCurrency(orderData.currency);
  return orderData;
}
