import type { CollectionConfig } from 'payload';

import {
  revalidateTracks,
  revalidateTracksDelete,
} from '../../hooks/revalidateContent';

const Tracks: CollectionConfig = {
  slug: 'tracks',
  labels: {
    singular: 'Track',
    plural: 'Tracks',
  },
  access: {
    read: () => true,
    update: () => true,
  },
  admin: {
    group: 'Music',
    defaultColumns: ['side', 'title', 'artist', 'release', 'updatedAt'],
    useAsTitle: 'title',
  },
  hooks: {
    afterChange: [revalidateTracks],
    afterDelete: [revalidateTracksDelete],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            {
              name: 'side',
              type: 'text',
              label: 'Side / Number',
              required: false,
              admin: {
                description: 'Record position, e.g. A1, B2',
                width: '25%',
              },
            },
            {
              name: 'title',
              type: 'text',
              required: false,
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
              name: 'release',
              type: 'relationship',
              relationTo: 'releases',
              label: 'Release',
              hasMany: false,
            },
            {
              name: 'description',
              type: 'textarea',
              required: false,
            },
          ],
        },
        {
          label: 'Audio',
          fields: [
            {
              type: 'group',
              name: 'audioGroup',
              label: 'Audio Files',
              fields: [
                {
                  name: 'audioHighQuality',
                  label: 'AIFF',
                  type: 'relationship',
                  relationTo: 'audio',
                  admin: {
                    description: 'Master / high-quality AIFF file',
                  },
                },
                {
                  name: 'audioUpload',
                  label: 'MP3',
                  type: 'relationship',
                  relationTo: 'audio',
                  admin: {
                    description: 'MP3 file',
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

export default Tracks;
