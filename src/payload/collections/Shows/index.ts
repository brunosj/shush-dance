import type { CollectionBeforeValidateHook, CollectionConfig } from 'payload';

import { resolveShowFromSourceUrl } from '../../../utilities/showEmbed';
import { admins } from '../../access/admins';
import { adminsOrPublished } from '../../access/adminsOrPublished';
import { createRichTextField } from '../../fields/createRichTextField';
import { slugField } from '../../fields/slug';
import {
  revalidateShows,
  revalidateShowsDelete,
} from '../../hooks/revalidateContent';
import formatShowSlug from '../../utilities/formatShowSlug';

const enrichShowFromSourceUrl: CollectionBeforeValidateHook = async ({
  data,
  operation,
}) => {
  if (!data || (operation !== 'create' && operation !== 'update')) {
    return data;
  }

  const sourceUrl =
    typeof data.sourceUrl === 'string' ? data.sourceUrl.trim() : '';
  if (!sourceUrl) {
    return data;
  }

  try {
    const resolved = await resolveShowFromSourceUrl(sourceUrl);
    data.platform = resolved.platform;
    data.embedUrl = resolved.embedUrl;
    data.thumbnailUrl = resolved.thumbnailUrl ?? null;
    data.authorName = resolved.authorName ?? null;

    const title = typeof data.title === 'string' ? data.title.trim() : '';
    if (!title && resolved.oembedTitle) {
      data.title = resolved.oembedTitle;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid show URL';
    throw new Error(message);
  }

  return data;
};

export const Shows: CollectionConfig = {
  slug: 'shows',
  labels: {
    singular: 'Show',
    plural: 'Shows',
  },
  admin: {
    group: 'Music',
    useAsTitle: 'title',
    defaultColumns: ['title', 'showDate', 'platform', 'updatedAt'],
  },
  defaultSort: '-showDate',
  versions: {
    drafts: true,
  },
  hooks: {
    beforeValidate: [enrichShowFromSourceUrl],
    afterChange: [revalidateShows],
    afterDelete: [revalidateShowsDelete],
  },
  access: {
    read: adminsOrPublished,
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
              label: 'Title',
              required: true,
            },
            {
              name: 'showDate',
              type: 'date',
              label: 'Show date',
              required: true,
              admin: {
                date: {
                  pickerAppearance: 'dayOnly',
                  displayFormat: 'yyyy-MM-dd',
                },
                description: 'Used to sort listings newest → oldest',
              },
            },
            {
              name: 'artists',
              type: 'relationship',
              relationTo: 'artists',
              hasMany: true,
              admin: {
                allowCreate: true,
              },
            },
            createRichTextField({ label: 'Description' }),
            {
              name: 'artwork',
              type: 'upload',
              relationTo: 'media',
              label: 'Artwork',
              admin: {
                description:
                  'Optional. Overrides the thumbnail from SoundCloud or Mixcloud.',
              },
            },
          ],
        },
        {
          label: 'Playback',
          fields: [
            {
              name: 'sourceUrl',
              type: 'text',
              label: 'SoundCloud or Mixcloud URL',
              required: true,
              admin: {
                description:
                  'Paste the share link from SoundCloud or Mixcloud. Saving fetches metadata and builds the embed.',
              },
            },
            {
              name: 'platform',
              type: 'select',
              options: [
                { label: 'SoundCloud', value: 'soundcloud' },
                { label: 'Mixcloud', value: 'mixcloud' },
              ],
              admin: {
                readOnly: true,
                position: 'sidebar',
              },
            },
            {
              name: 'embedUrl',
              type: 'text',
              admin: {
                readOnly: true,
                hidden: true,
              },
            },
            {
              name: 'thumbnailUrl',
              type: 'text',
              admin: {
                readOnly: true,
                hidden: true,
              },
            },
            {
              name: 'authorName',
              type: 'text',
              admin: {
                readOnly: true,
                hidden: true,
              },
            },
            {
              type: 'ui',
              name: 'embedPreview',
              admin: {
                components: {
                  Field: './components/ShowEmbedPreview#default',
                },
              },
            },
          ],
        },
      ],
    },
    slugField('title', {
      hooks: {
        beforeValidate: [formatShowSlug],
      },
    }),
  ],
};
