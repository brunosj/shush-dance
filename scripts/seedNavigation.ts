import { getPayload } from 'payload';

import { seedNavigation } from '../src/payload/globals/seedNavigation';
import config from '../src/payload/payload.config';

const payload = await getPayload({ config });
const seeded = await seedNavigation(payload);
const doc = await payload.findGlobal({
  slug: 'navigation',
  depth: 0,
});

const labels = (items: typeof doc.header) =>
  (items ?? [])
    .map((item) => item.link?.label)
    .filter(Boolean)
    .join(', ');

console.log(seeded ? 'Seeded navigation' : 'Navigation already saved');
console.log(`Header: ${labels(doc.header)}`);
console.log(`Footer: ${labels(doc.footer)}`);
