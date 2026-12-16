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

type MerchFormData = {
  isDigital?: boolean | null;
  itemType?: string | null;
  variants?: unknown[] | null;
};

const isClothing = (data: MerchFormData) => data?.itemType === 'clothing';

const hasSizeRows = (data: MerchFormData) =>
  isClothing(data) && Array.isArray(data?.variants) && data.variants.length > 0;

const shippingRegion = (
  name: string,
  additionalName: string,
  region: string,
) => ({
  type: 'row' as const,
  fields: [
    {
      name,
      type: 'number' as const,
      label: `${region} — first item`,
      required: true,
      min: 0,
      defaultValue: 0,
      admin: { width: '50%' },
    },
    {
      name: additionalName,
      type: 'number' as const,
      label: `${region} — each extra`,
      required: true,
      min: 0,
      defaultValue: 0,
      admin: { width: '50%' },
    },
  ],
});

export const Merch: CollectionConfig = {
  slug: 'merch',
  labels: {
    singular: 'Merch Item',
    plural: 'Merch Items',
  },
  admin: {
    group: 'Shop',
    useAsTitle: 'title',
    defaultColumns: ['title', 'itemType', 'price', 'releaseDate', '_status'],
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
          label: 'Product',
          fields: [
            {
              name: 'title',
              type: 'text',
              label: 'Title',
              required: true,
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'itemType',
                  type: 'select',
                  label: 'Item type',
                  required: true,
                  options: [
                    { label: 'Clothing', value: 'clothing' },
                    { label: 'Prints', value: 'prints' },
                    { label: 'Other', value: 'other' },
                  ],
                  admin: {
                    width: '50%',
                    description:
                      'Clothing can be sold by size. Prints and other use one stock number.',
                  },
                },
                {
                  name: 'releaseDate',
                  type: 'date',
                  label: 'Release date',
                  required: true,
                  admin: {
                    width: '50%',
                    date: {
                      pickerAppearance: 'dayOnly',
                      displayFormat: 'yyyy-MM-dd',
                    },
                    description:
                      'Shop listings sort newest to oldest by this date.',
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
          label: 'Photos',
          fields: [
            {
              name: 'mainImage',
              type: 'upload',
              relationTo: 'media',
              label: 'Main photo',
              required: true,
              admin: {
                description: 'Shown first on the product page.',
              },
            },
            {
              name: 'images',
              type: 'array',
              label: 'More photos',
              labels: {
                singular: 'Photo',
                plural: 'Photos',
              },
              admin: {
                description: 'Shown after the main photo.',
              },
              fields: [
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  label: 'Photo',
                  required: false,
                },
              ],
            },
          ],
        },
        {
          label: 'Price',
          fields: [
            {
              name: 'price',
              type: 'number',
              label: 'Price (EUR)',
              required: true,
              min: 0,
              admin: {
                description: 'EUR, without VAT.',
              },
            },
            {
              name: 'isDigital',
              type: 'checkbox',
              label: 'Digital product',
              defaultValue: false,
              admin: {
                description: 'No postage. Buyers are not charged shipping.',
              },
            },
            {
              name: 'shippingPrices',
              type: 'group',
              label: 'Shipping (EUR)',
              admin: {
                condition: (data) => data?.isDigital !== true,
                description:
                  'Without VAT. The first unit uses the first price. Every extra unit of this item uses the second.',
              },
              fields: [
                shippingRegion('germany', 'germanyAdditional', 'Germany'),
                shippingRegion('eu', 'euAdditional', 'EU'),
                shippingRegion(
                  'restOfWorld',
                  'restOfWorldAdditional',
                  'Rest of world',
                ),
              ],
            },
          ],
        },
        {
          label: 'Stock',
          fields: [
            {
              name: 'variants',
              type: 'array',
              label: 'Sizes',
              labels: {
                singular: 'Size',
                plural: 'Sizes',
              },
              admin: {
                condition: (data) => isClothing(data),
                description:
                  'One row per size. Add a color only when the same size comes in more than one. Leave stock empty for unlimited. These rows replace the single stock number.',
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
                        placeholder: 'Black',
                      },
                    },
                    {
                      name: 'stockQuantity',
                      type: 'number',
                      label: 'Stock',
                      min: 0,
                      admin: {
                        width: '34%',
                        description: 'Empty = unlimited',
                      },
                    },
                  ],
                },
              ],
            },
            {
              name: 'stockQuantity',
              type: 'number',
              label: 'Stock',
              required: false,
              min: 0,
              admin: {
                condition: (data) => !hasSizeRows(data),
                description:
                  'Leave empty for unlimited. Clothing sizes replace this number once you add them.',
              },
            },
          ],
        },
      ],
    },
    slugField('title'),
  ],
};
