import type { CollectionConfig } from 'payload';

import { admins } from '../../access/admins';
import { createRichTextField } from '../../fields/createRichTextField';
import { slugField } from '../../fields/slug';
import {
  revalidateEvents,
  revalidateEventsDelete,
} from '../../hooks/revalidateContent';
import { assignTicketTierAccessCodes } from '../../hooks/ticketTierSecretLink';
import {
  eventQrFollowupCountEndpoint,
  eventQrFollowupSendEndpoint,
  eventQrFollowupSendTestEndpoint,
  eventQrFollowupSyncDoorEndpoint,
} from '../../endpoints/eventQrFollowup';

export const Events: CollectionConfig = {
  slug: 'events',
  endpoints: [
    eventQrFollowupCountEndpoint,
    eventQrFollowupSyncDoorEndpoint,
    eventQrFollowupSendTestEndpoint,
    eventQrFollowupSendEndpoint,
  ],
  admin: {
    group: 'Events',
    useAsTitle: 'title',
    defaultColumns: [
      'title',
      'date',
      'location',
      'ticketsAvailable',
      'updatedAt',
    ],
  },
  defaultSort: '-date',
  hooks: {
    beforeChange: [assignTicketTierAccessCodes],
    afterChange: [revalidateEvents],
    afterDelete: [revalidateEventsDelete],
  },
  access: {
    read: () => true,
    update: admins,
    create: admins,
    delete: admins,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            {
              name: 'title',
              type: 'text',
              label: 'Event Title',
              required: true,
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'date',
                  type: 'date',
                  label: 'Event Date',
                  required: true,
                  admin: {
                    width: '33%',
                    date: {
                      pickerAppearance: 'dayOnly',
                      displayFormat: 'yyyy-MM-dd',
                    },
                  },
                },
                {
                  name: 'time',
                  type: 'text',
                  label: 'Event Time',
                  required: false,
                  admin: {
                    width: '33%',
                    placeholder: '21:00',
                    description: 'Shown on the site when the event is upcoming',
                  },
                },
                {
                  name: 'location',
                  type: 'text',
                  label: 'Event Location',
                  required: true,
                  admin: { width: '34%' },
                },
              ],
            },
            {
              name: 'artists',
              type: 'relationship',
              relationTo: 'artists',
              label: 'Artists',
              hasMany: true,
              admin: {
                allowCreate: true,
                isSortable: true,
                description:
                  'Search existing artists, or click + to create one here (name is enough).',
              },
            },
          ],
        },
        {
          label: 'Content',
          fields: [
            {
              name: 'images',
              type: 'array',
              label: 'Event Flyers',
              labels: {
                singular: 'Flyer',
                plural: 'Flyers',
              },
              required: false,
              fields: [
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                },
              ],
            },
            createRichTextField({
              label: 'Event Information',
            }),
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
              label: 'Legacy Event Flyer (single)',
              required: false,
              admin: {
                hidden: true,
                description:
                  'Legacy single-image field. Use Event Flyers instead.',
              },
            },
          ],
        },
        {
          label: 'Tickets',
          fields: [
            {
              name: 'ticketsAvailable',
              type: 'checkbox',
              label: 'Tickets Available',
              defaultValue: true,
            },
            {
              name: 'doorQrCheckIn',
              type: 'checkbox',
              label: 'QR door check-in',
              defaultValue: false,
              admin: {
                description:
                  'When on, each buyer gets QR codes, pretix door copy, and pretixSCAN check-in. When off, confirmation is list-at-the-door only.',
              },
            },
            {
              name: 'qrFollowupPanel',
              type: 'ui',
              admin: {
                condition: (data) => data.ticketsAvailable === true,
                components: {
                  Field: './components/EventQrFollowupControls#default',
                },
              },
            },
            {
              name: 'currency',
              type: 'select',
              label: 'Currency',
              required: true,
              defaultValue: 'EUR',
              options: [
                { label: 'EUR (€)', value: 'EUR' },
                { label: 'GBP (£)', value: 'GBP' },
              ],
              admin: {
                description:
                  'Ticket prices and Stripe charges use this currency.',
              },
            },
            {
              name: 'ticketTiers',
              type: 'array',
              label: 'Ticket Tiers',
              admin: {
                condition: (data) => data.ticketsAvailable === true,
              },
              fields: [
                {
                  name: 'tierName',
                  type: 'text',
                  label: 'Tier Name',
                  required: true,
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'price',
                      type: 'number',
                      label: 'Price (incl. VAT)',
                      required: true,
                      min: 0.01,
                      admin: {
                        description:
                          'Final customer-facing ticket price in the event currency, VAT included.',
                        step: 0.01,
                        width: '50%',
                      },
                    },
                    {
                      name: 'vatRate',
                      type: 'number',
                      label: 'VAT rate (%)',
                      defaultValue: 7,
                      min: 0,
                      max: 100,
                      admin: {
                        description:
                          'VAT rate included in the price above. Defaults to 7%. Override for UK events (e.g. 20% or 0%) as needed.',
                        step: 0.01,
                        width: '50%',
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'visible',
                      type: 'checkbox',
                      label: 'Visible',
                      defaultValue: true,
                      admin: { width: '50%' },
                    },
                    {
                      name: 'strikeThrough',
                      type: 'checkbox',
                      label: 'Strike Through',
                      defaultValue: false,
                      admin: { width: '50%' },
                    },
                  ],
                },
                {
                  name: 'maxQuantity',
                  type: 'number',
                  label: 'Max tickets',
                  min: 1,
                  admin: {
                    description:
                      'Optional cap on paid sales for this tier. Refunded or cancelled sales free slots. Leave empty for no limit.',
                    step: 1,
                  },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'secretLink',
                      type: 'checkbox',
                      label: 'Secret link',
                      defaultValue: false,
                      admin: {
                        width: '50%',
                        description:
                          'Sell this tier only via a guest URL, not on the event page.',
                      },
                    },
                    {
                      name: 'accessCode',
                      type: 'text',
                      label: 'Guest link code',
                      admin: {
                        width: '50%',
                        readOnly: true,
                        condition: (_data, siblingData) =>
                          Boolean(siblingData?.secretLink),
                        description: 'Copy the guest URL after save.',
                      },
                    },
                  ],
                },
                {
                  type: 'collapsible',
                  label: 'Checkout questions',
                  admin: {
                    initCollapsed: true,
                  },
                  fields: [
                    {
                      name: 'buyerQuestions',
                      type: 'array',
                      label: 'Questions (onsite cart)',
                      admin: {
                        description:
                          'Optional questions asked at checkout, once per ticket unit (e.g. meal choice, allergies). Not used for Payment Links.',
                      },
                      fields: [
                        {
                          name: 'key',
                          type: 'text',
                          label: 'Field key',
                          required: true,
                          admin: {
                            description: 'Stable id, e.g. meal or allergies',
                          },
                        },
                        {
                          name: 'label',
                          type: 'text',
                          label: 'Label',
                          required: true,
                        },
                        {
                          type: 'row',
                          fields: [
                            {
                              name: 'type',
                              type: 'select',
                              label: 'Type',
                              required: true,
                              defaultValue: 'select',
                              options: [
                                { label: 'Select', value: 'select' },
                                { label: 'Short text', value: 'text' },
                                { label: 'Long text', value: 'textarea' },
                              ],
                              admin: { width: '50%' },
                            },
                            {
                              name: 'required',
                              type: 'checkbox',
                              label: 'Required',
                              defaultValue: true,
                              admin: { width: '50%' },
                            },
                          ],
                        },
                        {
                          name: 'options',
                          type: 'array',
                          label: 'Select options',
                          admin: {
                            condition: (_, siblingData) =>
                              siblingData?.type === 'select',
                          },
                          fields: [
                            {
                              name: 'value',
                              type: 'text',
                              required: true,
                            },
                          ],
                        },
                        {
                          name: 'helpText',
                          type: 'text',
                          label: 'Help text',
                        },
                      ],
                    },
                  ],
                },
                {
                  type: 'collapsible',
                  label: 'Stripe / Payment Link',
                  admin: {
                    initCollapsed: true,
                  },
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'stripePriceId',
                          type: 'text',
                          label: 'Stripe Price ID',
                          required: false,
                          admin: {
                            width: '50%',
                            description:
                              'For Payment Link / Checkout sales (not onsite cart). Paste the Stripe Price ID (price_…) — not prod_… or plink_…. Sync from Stripe matches this.',
                          },
                        },
                        {
                          name: 'ticketLink',
                          type: 'text',
                          label: 'Ticket / Payment Link URL',
                          required: false,
                          admin: {
                            width: '50%',
                            description:
                              'Optional reference URL for this tier’s Payment Link. Sync matches on Stripe Price ID above, not this URL.',
                          },
                        },
                      ],
                    },
                  ],
                },
                {
                  name: 'pretixItemId',
                  type: 'number',
                  label: 'pretix item id',
                  admin: {
                    readOnly: true,
                    description:
                      'Set when this tier is copied to the door list.',
                  },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Email & Stripe advanced',
              admin: {
                initCollapsed: true,
                condition: (data) => data.ticketsAvailable === true,
              },
              fields: [
                {
                  ...createRichTextField({
                    label: 'Ticket Email Footer',
                  }),
                  admin: {
                    description:
                      'Optional content appended to ticket confirmation emails below the SHUSH crew signature.',
                  },
                },
                {
                  name: 'stripeCatalogMatchKey',
                  type: 'text',
                  label: 'Stripe catalog match key',
                  required: false,
                  admin: {
                    description:
                      'Optional fallback only. Prefer Stripe Price ID on each tier. If you paste a price_… / prod_… here it will also match, but the tier field is the right place. Metadata keys cms_event_key / cms_catalog_key still work too.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Ticket sales',
          fields: [
            {
              name: 'ticketSales',
              type: 'join',
              collection: 'ticket-sales',
              on: 'event',
              admin: {
                allowCreate: false,
                defaultColumns: [
                  'ticketNumber',
                  'customerEmail',
                  'ticketTier',
                  'totalQuantity',
                  'total',
                  'paymentStatus',
                  'status',
                  'doorSync',
                  'createdAt',
                ],
                description:
                  'Paid ticket sales linked to this event (ticket-sales.event).',
              },
            },
          ],
        },
      ],
    },
    slugField(),
    {
      name: 'qrFollowupSendStatus',
      type: 'select',
      label: 'QR follow-up send',
      defaultValue: 'draft',
      options: [
        { label: 'Not sent', value: 'draft' },
        { label: 'Sending', value: 'sending' },
        { label: 'Sent', value: 'sent' },
      ],
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) =>
          data.ticketsAvailable === true && data.doorQrCheckIn === true,
      },
    },
    {
      name: 'qrFollowupSentCount',
      type: 'number',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) =>
          data.ticketsAvailable === true && data.doorQrCheckIn === true,
      },
    },
    {
      name: 'qrFollowupFailedCount',
      type: 'number',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) =>
          data.ticketsAvailable === true && data.doorQrCheckIn === true,
      },
    },
    {
      name: 'qrFollowupSkippedCount',
      type: 'number',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) =>
          data.ticketsAvailable === true && data.doorQrCheckIn === true,
      },
    },
    {
      name: 'qrFollowupCompletedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) =>
          data.ticketsAvailable === true && data.doorQrCheckIn === true,
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
    },
    {
      name: 'pretixEvent',
      type: 'text',
      label: 'pretix event slug',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Door-list event on door.shush.dance. Created on the first paid sale.',
      },
    },
  ],
};
