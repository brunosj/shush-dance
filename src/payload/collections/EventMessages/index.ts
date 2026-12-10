import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload';

import { admins } from '../../access/admins';
import { createRichTextField } from '../../fields/createRichTextField';
import {
  eventMessageRecipientCountEndpoint,
  eventMessageSendEndpoint,
  eventMessageSendTestEndpoint,
} from '../../endpoints/eventMessages';
import { listPaidHoldersForEvent } from '../../services/eventMessageRecipients';

function eventIdFromValue(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'id' in value) {
    const id = (value as { id?: unknown }).id;
    return typeof id === 'string' ? id : null;
  }
  return null;
}

const refreshRecipientCount: CollectionBeforeChangeHook = async ({
  data,
  req,
}) => {
  const eventId = eventIdFromValue(data?.event);
  if (!eventId) {
    data.recipientCount = 0;
    return data;
  }
  const recipients = await listPaidHoldersForEvent(req.payload, eventId);
  data.recipientCount = recipients.length;
  return data;
};

export const EventMessages: CollectionConfig = {
  slug: 'event-messages',
  endpoints: [
    eventMessageRecipientCountEndpoint,
    eventMessageSendTestEndpoint,
    eventMessageSendEndpoint,
  ],
  labels: {
    singular: 'Event message',
    plural: 'Event messages',
  },
  admin: {
    group: 'Events',
    useAsTitle: 'subject',
    defaultColumns: [
      'subject',
      'event',
      '_status',
      'sendStatus',
      'sentCount',
      'failedCount',
      'updatedAt',
    ],
  },
  versions: {
    drafts: true,
  },
  access: {
    read: admins,
    create: admins,
    update: admins,
    delete: admins,
  },
  hooks: {
    beforeChange: [refreshRecipientCount],
  },
  fields: [
    {
      name: 'event',
      type: 'relationship',
      relationTo: 'events',
      required: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'sendStatus',
      type: 'select',
      label: 'Send status',
      defaultValue: 'draft',
      options: [
        { label: 'Not sent', value: 'draft' },
        { label: 'Sending', value: 'sending' },
        { label: 'Sent', value: 'sent' },
      ],
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'recipientCount',
      type: 'number',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Unique paid ticket holders for the selected event (updated when you save).',
      },
    },
    {
      name: 'sentCount',
      type: 'number',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'failedCount',
      type: 'number',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'completedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Message',
          fields: [
            {
              name: 'subject',
              type: 'text',
              required: false,
              admin: {
                description: 'Required before you send or publish.',
              },
            },
            createRichTextField({ label: 'Body' }),
            {
              name: 'sendPanel',
              type: 'ui',
              admin: {
                components: {
                  Field: './components/EventMessageSendControls#default',
                },
              },
            },
          ],
        },
        {
          label: 'Delivery log',
          fields: [
            {
              name: 'deliveryLog',
              type: 'array',
              admin: {
                readOnly: true,
              },
              fields: [
                {
                  name: 'email',
                  type: 'email',
                  required: true,
                },
                {
                  name: 'status',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Sent', value: 'sent' },
                    { label: 'Failed', value: 'failed' },
                  ],
                },
                {
                  name: 'error',
                  type: 'textarea',
                },
                {
                  name: 'sentAt',
                  type: 'date',
                  admin: {
                    date: { pickerAppearance: 'dayAndTime' },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
