import { Reveal } from '../../../_components/Reveal';
import { DashboardClient } from './page.client';

export const metadata = {
  title: 'Sales Dashboard',
};

export default function DashboardPage() {
  return (
    <main className="page-pad container mx-auto px-4 pb-16">
      <Reveal immediate variant="fadeUp">
        <DashboardClient />
      </Reveal>
    </main>
  );
}
