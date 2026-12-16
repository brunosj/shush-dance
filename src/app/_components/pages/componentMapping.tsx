// componentMapping.tsx
import CartPage from './CartPage';
import ContentPage from './ContentPage';
import EventsPage from './EventsPage';
import HomePage from './HomePage';
import ImprintPage from './ImprintPage';
import MerchPage from './MerchPage';
import ReleasesPage from './ReleasesPage';
import ShowsPage from './ShowsPage';

const componentMapping: { [key: string]: React.FC<{ data: any }> } = {
  home: HomePage,
  cart: CartPage,
  events: EventsPage,
  releases: ReleasesPage,
  shows: ShowsPage,
  imprint: ImprintPage,
  merch: MerchPage,
  newsletter: ContentPage,
};

export { ContentPage as DefaultPageComponent };
export default componentMapping;
