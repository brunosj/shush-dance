import type { CollectionConfig } from 'payload';

import { admins } from '../../access/admins';
import { adminsOrPublished } from '../../access/adminsOrPublished';
import { createRichTextField } from '../../fields/createRichTextField';
import { slugField } from '../../fields/slug';
import {
  revalidateReleases,
  revalidateReleasesDelete,
} from '../../hooks/revalidateContent';

export const Releases: CollectionConfig = {
  slug: 'releases',
  admin: {
    group: 'Shop',
    useAsTitle: 'title',
    defaultColumns: [
      'title',
      'artist',
      'catalogNumber',
      'releaseDate',
      'price',
    ],
  },
  defaultSort: '-releaseDate',
  versions: {
    drafts: true,
  },
  hooks: {
    afterChange: [revalidateReleases],
    afterDelete: [revalidateReleasesDelete],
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
              label: 'Release Title',
              required: true,
            },
            {
              name: 'artist',
              type: 'relationship',
              relationTo: 'artists',
              label: 'Artist',
              required: true,
              admin: {
                allowCreate: true,
                description:
                  'Search existing artists, or click + to create one here (name is enough).',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'catalogNumber',
                  type: 'text',
                  label: 'Catalog Number',
                  required: true,
                  admin: {
                    width: '33%',
                  },
                },
                {
                  name: 'releaseYear',
                  type: 'number',
                  label: 'Release Year',
                  required: true,
                  admin: {
                    width: '33%',
                  },
                },
                {
                  name: 'releaseDate',
                  type: 'date',
                  label: 'Release Date',
                  required: true,
                  admin: {
                    width: '34%',
                    date: {
                      pickerAppearance: 'dayOnly',
                      displayFormat: 'yyyy-MM-dd',
                    },
                    description: 'Used to sort shop listings newest → oldest',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Content',
          fields: [
            createRichTextField({
              label: 'Description',
            }),
            createRichTextField({
              label: 'Credits',
            }),
          ],
        },
        {
          label: 'Tracks',
          fields: [
            {
              name: 'tracksPanel',
              type: 'ui',
              admin: {
                components: {
                  Field: './components/ReleaseTracksPanel#default',
                },
              },
            },
          ],
        },
        {
          label: 'Media',
          fields: [
            {
              name: 'artwork',
              type: 'upload',
              relationTo: 'media',
              label: 'Artwork',
              required: true,
            },
            {
              name: 'images',
              type: 'array',
              label: 'Additional Images',
              fields: [
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  label: 'Image',
                  required: true,
                },
              ],
            },
          ],
        },
        {
          label: 'Pricing',
          fields: [
            {
              name: 'price',
              type: 'number',
              label: 'Price (EUR)',
              required: false,
              min: 0,
              admin: {
                description:
                  'Price in EUR (without VAT). Leave empty if not for sale.',
              },
            },
            {
              name: 'shippingPrices',
              type: 'group',
              label: 'Shipping Prices (EUR)',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'germany',
                      type: 'number',
                      label: 'Germany - First Item',
                      required: true,
                      min: 0,
                      defaultValue: 0,
                      admin: {
                        width: '50%',
                      },
                    },
                    {
                      name: 'germanyAdditional',
                      type: 'number',
                      label: 'Germany - Each Additional',
                      required: true,
                      min: 0,
                      defaultValue: 0,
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
                      name: 'eu',
                      type: 'number',
                      label: 'EU - First Item',
                      required: true,
                      min: 0,
                      defaultValue: 0,
                      admin: {
                        width: '50%',
                      },
                    },
                    {
                      name: 'euAdditional',
                      type: 'number',
                      label: 'EU - Each Additional',
                      required: true,
                      min: 0,
                      defaultValue: 0,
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
                      name: 'restOfWorld',
                      type: 'number',
                      label: 'Rest of World - First Item',
                      required: true,
                      min: 0,
                      defaultValue: 0,
                      admin: {
                        width: '50%',
                      },
                    },
                    {
                      name: 'restOfWorldAdditional',
                      type: 'number',
                      label: 'Rest of World - Each Additional',
                      required: true,
                      min: 0,
                      defaultValue: 0,
                      admin: {
                        width: '50%',
                      },
                    },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'stockQuantity',
                  type: 'number',
                  label: 'Stock Quantity',
                  required: false,
                  min: 0,
                  admin: {
                    width: '33%',
                    description: 'Leave empty for unlimited stock',
                  },
                },
                {
                  name: 'isDigital',
                  type: 'checkbox',
                  label: 'Digital Release',
                  defaultValue: false,
                  admin: {
                    width: '33%',
                    description:
                      'Check if this is a digital release (no shipping required)',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    slugField('title'),
  ],
};
