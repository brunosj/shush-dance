// componentMapping.tsx
import CartPage from '@/app/_components/cart/CartPage';

import ContentPage from './ContentPage';
import EventsPage from './EventsPage';
import HomePage from './HomePage';
import ImprintPage from './ImprintPage';
import ReleasesPage from './ReleasesPage';
import ShopPage from './ShopPage';
import ShowsPage from './ShowsPage';

const componentMapping: { [key: string]: React.FC<{ data: any }> } = {
  home: HomePage,
  cart: CartPage,
  events: EventsPage,
  releases: ReleasesPage,
  shows: ShowsPage,
  imprint: ImprintPage,
  shop: ShopPage,
  merch: ShopPage,
  newsletter: ContentPage,
};

export { ContentPage as DefaultPageComponent };
export default componentMapping;
