import type { CollectionConfig } from 'payload';

import { TSHIRT_SIZES } from '../../../utilities/productVariants';
import { admins } from '../../access/admins';
import { adminsOrPublished } from '../../access/adminsOrPublished';
import { createRichTextField } from '../../fields/createRichTextField';
import { slugField } from '../../fields/slug';
import {
  revalidateMerch,
  revalidateMerchDelete,
} from '../../hooks/revalidateContent';

export const Merch: CollectionConfig = {
  slug: 'merch',
  labels: {
    singular: 'Merch Item',
    plural: 'Merch Items',
  },
  admin: {
    group: 'Shop',
    useAsTitle: 'title',
    defaultColumns: ['title', 'itemType', 'releaseDate', 'price', 'updatedAt'],
  },
  defaultSort: '-releaseDate',
  versions: {
    drafts: true,
  },
  hooks: {
    afterChange: [revalidateMerch],
    afterDelete: [revalidateMerchDelete],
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
          label: 'Info',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  label: 'Title',
                  required: true,
                  admin: { width: '34%' },
                },
                {
                  name: 'itemType',
                  type: 'select',
                  label: 'Item Type',
                  required: true,
                  options: [
                    { label: 'Clothing', value: 'clothing' },
                    { label: 'Prints', value: 'prints' },
                    { label: 'Other', value: 'other' },
                  ],
                  admin: { width: '33%' },
                },
                {
                  name: 'releaseDate',
                  type: 'date',
                  label: 'Release Date',
                  required: true,
                  admin: {
                    width: '33%',
                    date: {
                      pickerAppearance: 'dayOnly',
                      displayFormat: 'yyyy-MM-dd',
                    },
                    description: 'Used to sort shop listings newest → oldest',
                  },
                },
              ],
            },
            createRichTextField({
              label: 'Description',
            }),
          ],
        },
        {
          label: 'Pricing',
          fields: [
            {
              name: 'price',
              type: 'number',
              label: 'Price (EUR)',
              required: true,
              min: 0,
              admin: {
                description: 'Price in EUR (without VAT)',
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
                    description:
                      'Leave empty for unlimited stock. Ignored when Variants are filled in for clothing.',
                  },
                },
                {
                  name: 'isDigital',
                  type: 'checkbox',
                  label: 'Digital Product',
                  defaultValue: false,
                  admin: {
                    width: '33%',
                    description:
                      'Check if this is a digital product (no shipping required)',
                  },
                },
              ],
            },
            {
              name: 'variants',
              type: 'array',
              label: 'Variants',
              admin: {
                condition: (data) => data.itemType === 'clothing',
                description:
                  'Optional per size (and color) stock. When set, shop and checkout use these rows instead of Stock Quantity above.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'size',
                      type: 'select',
                      label: 'Size',
                      required: true,
                      options: TSHIRT_SIZES.map((size) => ({
                        label: size,
                        value: size,
                      })),
                      admin: { width: '33%' },
                    },
                    {
                      name: 'color',
                      type: 'text',
                      label: 'Color',
                      admin: {
                        width: '33%',
                        description: 'Optional (e.g. Black, White)',
                      },
                    },
                    {
                      name: 'stockQuantity',
                      type: 'number',
                      label: 'Stock',
                      min: 0,
                      admin: {
                        width: '34%',
                        description: 'Empty = unlimited for this row',
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Images',
          fields: [
            {
              name: 'mainImage',
              type: 'upload',
              relationTo: 'media',
              label: 'Main Image',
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
                  required: false,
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
