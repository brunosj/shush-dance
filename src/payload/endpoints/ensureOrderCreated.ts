import type { Endpoint } from 'payload';
import Stripe from 'stripe';

import { processStripeOrderSuccess } from '../utils/processStripeOrder';
import { retrieveStripeProcessingFeeCents } from '../utils/stripeFees';
import { readValidatedOrderDataFromMetadata } from '../utils/validateOrderData';

let stripeInstance: Stripe | null = null;
const getStripeInstance = (): Stripe => {
  if (!stripeInstance) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2025-08-27.basil',
      maxNetworkRetries: 3,
      timeout: 10000,
    });
  }
  return stripeInstance;
};

export const ensureOrderCreatedEndpoint: Endpoint = {
  path: '/ensure-order-created',
  method: 'post',
  handler: async (req) => {
    try {
      const body = (await req.json()) as { paymentIntentId?: string };
      const { paymentIntentId } = body;

      if (!paymentIntentId) {
        return Response.json(
          {
            error: 'Payment intent ID required',
          },
          { status: 400 },
        );
      }

      console.log(
        `🔍 Fallback: Checking if order exists for payment intent: ${paymentIntentId}`,
      );

      const stripe = getStripeInstance();
      let paymentMethodType = 'unknown';
      const paymentIntent =
        await stripe.paymentIntents.retrieve(paymentIntentId);

      if (paymentIntent.status !== 'succeeded') {
        return Response.json({
          success: true,
          message: `Payment not yet completed (status: ${paymentIntent.status})`,
          webhookWorked: true,
          deferred: true,
        });
      }

      const validatedOrderData = readValidatedOrderDataFromMetadata(
        paymentIntent.metadata,
      );
      const expectedAmount = Math.round(validatedOrderData.totals.total * 100);
      if (
        paymentIntent.currency !== validatedOrderData.stripeCurrency ||
        paymentIntent.amount_received !== expectedAmount
      ) {
        return Response.json(
          {
            error: 'Paid amount or currency does not match validated order',
          },
          { status: 400 },
        );
      }

      if (paymentIntent.payment_method) {
        const paymentMethod = await stripe.paymentMethods.retrieve(
          paymentIntent.payment_method as string,
        );
        paymentMethodType = paymentMethod.type;
      }
      const detectedPaymentMethod =
        paymentMethodType === 'paypal' ? 'paypal' : 'stripe';
      const orderNumber = `SHUSH-ORDER-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      let stripeFeeEuros: number | null = null;
      try {
        const feeCents = await retrieveStripeProcessingFeeCents(
          stripe,
          paymentIntentId,
        );
        if (feeCents !== null) {
          stripeFeeEuros = feeCents / 100;
        }
      } catch (error) {
        console.warn('Could not retrieve Stripe processing fee:', error);
      }

      const result = await processStripeOrderSuccess(
        req.payload,
        paymentIntentId,
        validatedOrderData,
        detectedPaymentMethod,
        orderNumber,
        { isFallback: true, stripeFeeEuros },
      );

      console.log('🎉 Fallback order creation completed successfully');

      return Response.json({
        success: true,
        message: result.created
          ? 'Fallback order created successfully'
          : 'Order already exists',
        webhookWorked: !result.created,
      });
    } catch (error: any) {
      console.error('❌ Fallback order creation failed:', error);
      return Response.json(
        {
          error: 'Failed to ensure order creation',
          details: error.message,
        },
        { status: 500 },
      );
    }
  },
};
