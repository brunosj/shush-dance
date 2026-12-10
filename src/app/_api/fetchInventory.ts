import type { Merch, Release } from '../../payload/payload-types';
import { checkAuth } from './fetchSales';

export async function fetchInventory(): Promise<{
  merch: Merch[];
  releases: Release[];
}> {
  try {
    const user = await checkAuth();
    if (!user) {
      throw new Error('Not authenticated');
    }

    const base = process.env.NEXT_PUBLIC_PAYLOAD_URL;
    const [merchRes, releasesRes] = await Promise.all([
      fetch(`${base}/api/merch?limit=500&depth=0`, { credentials: 'include' }),
      fetch(`${base}/api/releases?limit=500&depth=0`, {
        credentials: 'include',
      }),
    ]);

    const merchJson = merchRes.ok ? await merchRes.json() : { docs: [] };
    const releasesJson = releasesRes.ok
      ? await releasesRes.json()
      : { docs: [] };

    return {
      merch: Array.isArray(merchJson.docs) ? merchJson.docs : [],
      releases: Array.isArray(releasesJson.docs) ? releasesJson.docs : [],
    };
  } catch (error) {
    console.error('Error fetching inventory:', error);
    return { merch: [], releases: [] };
  }
}
