import type { CollectionAfterChangeHook, CollectionConfig } from 'payload';

import { admins } from '../../access/admins';
import { cancelDoorTickets } from '../../services/ticketDoor';

const cancelDoorTicketsOnClose: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
}) => {
  const closed = (
    sale: { status?: string; paymentStatus?: string } | undefined,
  ) =>
    sale?.status === 'refunded' ||
    sale?.status === 'cancelled' ||
    sale?.paymentStatus === 'refunded';
  if (!closed(doc) || closed(previousDoc)) return doc;
  await cancelDoorTickets(doc);
  return doc;
};

export const TicketSales: CollectionConfig = {
  slug: 'ticket-sales',
  labels: {
    singular: 'Ticket Sale',
    plural: 'Ticket Sales',
  },
  admin: {
    group: 'Events',
    useAsTitle: 'ticketNumber',
    defaultColumns: [
      'ticketNumber',
      'customerEmail',
      'event',
      'ticketTier',
      'totalQuantity',
      'total',
      'status',
      'doorSync',
      'createdAt',
    ],
  },
  access: {
    read: admins,
    update: admins,
    create: admins,
    delete: admins,
  },
  fields: [
    {
      name: 'totalQuantity',
      type: 'number',
      label: 'Total Quantity',
      admin: {
        description: 'Total number of tickets (sum of all ticket quantities)',
        readOnly: true,
        position: 'sidebar',
      },
      hooks: {
        beforeChange: [
          ({ siblingData }) => {
            // Calculate total quantity from tickets array
            if (siblingData.tickets && Array.isArray(siblingData.tickets)) {
              return siblingData.tickets.reduce(
                (total: number, ticket: any) => {
                  return total + (ticket.quantity || 0);
                },
                0,
              );
            }
            return 0;
          },
        ],
      },
    },
    {
      name: 'total',
      type: 'number',
      label: 'Total Amount',
      admin: {
        description: 'Total amount from ticketTotals.total',
        readOnly: true,
        position: 'sidebar',
        step: 0.01,
      },
      hooks: {
        beforeChange: [
          ({ siblingData }) => {
            // Get total from ticketTotals
            return siblingData?.ticketTotals?.total || 0;
          },
        ],
      },
    },
    {
      name: 'status',
      type: 'select',
      label: 'Ticket Status',
      required: true,
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Used', value: 'used' },
        { label: 'Cancelled', value: 'cancelled' },
        { label: 'Refunded', value: 'refunded' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'paymentStatus',
      type: 'select',
      label: 'Payment Status',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Paid', value: 'paid' },
        { label: 'Failed', value: 'failed' },
        { label: 'Refunded', value: 'refunded' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'doorSync',
      type: 'select',
      label: 'Door list',
      defaultValue: 'pending',
      options: [
        { label: 'Synced', value: 'synced' },
        { label: 'Pending', value: 'pending' },
        { label: 'Failed', value: 'failed' },
      ],
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Whether each admission has been copied to pretix.',
      },
    },
    {
      name: 'event',
      type: 'relationship',
      relationTo: 'events',
      label: 'Event',
      required: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'The event this ticket is for (can be set manually later)',
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Ticket Details',
          fields: [
            {
              name: 'ticketNumber',
              type: 'text',
              label: 'Ticket Number',
              required: true,
              unique: true,
              admin: {
                description: 'Auto-generated unique ticket number',
              },
            },
            {
              name: 'ticketTier',
              type: 'text',
              label: 'Ticket Tier',
              required: true,
              admin: {
                description: 'The tier/type of ticket purchased',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'paymentMethod',
                  type: 'select',
                  label: 'Payment Method',
                  required: true,
                  options: [
                    { label: 'Stripe', value: 'stripe' },
                    { label: 'PayPal', value: 'paypal' },
                  ],
                  admin: {
                    width: '50%',
                  },
                },
                {
                  name: 'currency',
                  type: 'select',
                  label: 'Currency',
                  defaultValue: 'EUR',
                  options: [
                    { label: 'EUR', value: 'EUR' },
                    { label: 'GBP', value: 'GBP' },
                  ],
                  admin: {
                    width: '50%',
                    description: 'Currency charged for this ticket sale',
                    readOnly: true,
                  },
                },
              ],
            },
            {
              name: 'eventTitle',
              type: 'text',
              label: 'Event Title',
              admin: {
                readOnly: true,
                description: 'Copied from the event at checkout',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'eventDate',
                  type: 'date',
                  label: 'Event Date',
                  admin: {
                    readOnly: true,
                    width: '50%',
                  },
                },
                {
                  name: 'eventLocation',
                  type: 'text',
                  label: 'Event Location',
                  admin: {
                    readOnly: true,
                    width: '50%',
                  },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Payment',
              admin: {
                initCollapsed: true,
              },
              fields: [
                {
                  name: 'transactionId',
                  type: 'text',
                  label: 'Transaction ID',
                  admin: {
                    readOnly: true,
                    description: 'Payment processor transaction ID',
                  },
                },
                {
                  name: 'stripeFee',
                  type: 'number',
                  label: 'Stripe Fee',
                  admin: {
                    description:
                      'Actual Stripe processing fee for this sale (allocated share of the PaymentIntent fee), in the sale currency.',
                    step: 0.01,
                    readOnly: true,
                  },
                },
                {
                  name: 'confirmationEmailSent',
                  type: 'checkbox',
                  label: 'Confirmation email sent',
                  defaultValue: false,
                  admin: {
                    readOnly: true,
                    description:
                      'Used to retry ticket email delivery safely after payment processing.',
                  },
                },
                {
                  name: 'qrEmailSent',
                  type: 'checkbox',
                  label: 'QR email sent',
                  defaultValue: false,
                  admin: {
                    readOnly: true,
                    description:
                      'Set only after the buyer email included a QR code. Older confirmation emails leave this off.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Customer Info',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'customerEmail',
                  type: 'email',
                  label: 'Email',
                  required: true,
                  admin: {
                    width: '50%',
                  },
                },
                {
                  name: 'customerPhone',
                  type: 'text',
                  label: 'Phone',
                  admin: {
                    width: '50%',
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'firstName',
                  type: 'text',
                  label: 'First Name',
                  required: true,
                  admin: {
                    width: '50%',
                  },
                },
                {
                  name: 'lastName',
                  type: 'text',
                  label: 'Last Name',
                  required: true,
                  admin: {
                    width: '50%',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Ticket Items',
          fields: [
            {
              name: 'tickets',
              type: 'array',
              label: 'Tickets',
              required: true,
              fields: [
                {
                  name: 'ticketName',
                  type: 'text',
                  label: 'Ticket Name',
                  required: true,
                  admin: {
                    description: 'Name of the ticket from cart',
                  },
                },
                {
                  name: 'ticketDescription',
                  type: 'text',
                  label: 'Ticket Description',
                  admin: {
                    description: 'Description of the ticket from cart',
                  },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'quantity',
                      type: 'number',
                      label: 'Quantity',
                      required: true,
                      min: 1,
                      admin: {
                        width: '33%',
                      },
                    },
                    {
                      name: 'unitPrice',
                      type: 'number',
                      label: 'Unit Price',
                      required: true,
                      admin: {
                        width: '33%',
                        step: 0.01,
                      },
                    },
                    {
                      name: 'lineTotal',
                      type: 'number',
                      label: 'Line Total',
                      required: true,
                      admin: {
                        width: '34%',
                        step: 0.01,
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'vatRate',
                      type: 'number',
                      label: 'VAT Rate (%)',
                      admin: {
                        width: '33%',
                        step: 0.01,
                      },
                    },
                    {
                      name: 'unitNet',
                      type: 'number',
                      label: 'Unit Net',
                      admin: {
                        width: '33%',
                        step: 0.01,
                      },
                    },
                    {
                      name: 'vatAmount',
                      type: 'number',
                      label: 'VAT Amount',
                      admin: {
                        width: '34%',
                        step: 0.01,
                      },
                    },
                  ],
                },
                {
                  name: 'answerSets',
                  type: 'array',
                  label: 'Per-unit buyer answers',
                  admin: {
                    description:
                      'One entry per ticket unit when checkout questions were answered',
                  },
                  fields: [
                    {
                      name: 'answers',
                      type: 'array',
                      label: 'Answers',
                      fields: [
                        {
                          name: 'key',
                          type: 'text',
                          required: true,
                        },
                        {
                          name: 'label',
                          type: 'text',
                          required: true,
                        },
                        {
                          name: 'value',
                          type: 'textarea',
                        },
                      ],
                    },
                  ],
                },
                {
                  type: 'collapsible',
                  label: 'Technical',
                  admin: {
                    initCollapsed: true,
                  },
                  fields: [
                    {
                      name: 'cartItemId',
                      type: 'text',
                      label: 'Cart Item ID',
                      admin: {
                        readOnly: true,
                        description: 'Original cart item identifier',
                      },
                    },
                    {
                      name: 'stripePriceId',
                      type: 'text',
                      label: 'Stripe Price ID',
                      admin: {
                        readOnly: true,
                        description:
                          'Stripe Price ID when this line came from a Payment Link / Checkout sync',
                      },
                    },
                    {
                      name: 'tierId',
                      type: 'text',
                      label: 'Tier ID',
                      admin: {
                        readOnly: true,
                        description: 'Payload ticket tier ID from the event',
                      },
                    },
                    {
                      name: 'eventId',
                      type: 'text',
                      label: 'Event ID',
                      admin: {
                        readOnly: true,
                        description: 'Payload event ID for this ticket line',
                      },
                    },
                  ],
                },
              ],
            },
            {
              name: 'ticketTotals',
              type: 'group',
              label: 'Ticket Totals',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'subtotal',
                      type: 'number',
                      label: 'Subtotal (excl. VAT)',
                      required: true,
                      admin: {
                        width: '33%',
                        step: 0.01,
                      },
                    },
                    {
                      name: 'vat',
                      type: 'number',
                      label: 'VAT',
                      required: true,
                      admin: {
                        width: '33%',
                        step: 0.01,
                      },
                    },
                    {
                      name: 'total',
                      type: 'number',
                      label: 'Total',
                      required: true,
                      admin: {
                        width: '34%',
                        step: 0.01,
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Door',
          fields: [
            {
              name: 'admissions',
              type: 'array',
              label: 'Admissions',
              admin: {
                description:
                  'One QR code per person. pretixSCAN reads the token.',
              },
              fields: [
                {
                  name: 'token',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'tierName',
                  type: 'text',
                },
                {
                  name: 'holderName',
                  type: 'text',
                },
                {
                  name: 'pretixOrderCode',
                  type: 'text',
                  admin: { readOnly: true },
                },
                {
                  name: 'pretixSyncStatus',
                  type: 'select',
                  defaultValue: 'pending',
                  options: [
                    { label: 'Pending', value: 'pending' },
                    { label: 'Synced', value: 'synced' },
                    { label: 'Failed', value: 'failed' },
                  ],
                },
                {
                  name: 'pretixSyncError',
                  type: 'text',
                },
                {
                  name: 'scannedAt',
                  type: 'date',
                  admin: {
                    date: { pickerAppearance: 'dayAndTime' },
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Notes',
          fields: [
            {
              name: 'customerNotes',
              type: 'textarea',
              label: 'Customer Notes',
            },
            {
              name: 'internalNotes',
              type: 'textarea',
              label: 'Internal Notes',
              admin: {
                description: 'Internal notes (not visible to customer)',
              },
            },
          ],
        },
      ],
    },
  ],
  hooks: {
    afterChange: [cancelDoorTicketsOnClose],
  },
};
