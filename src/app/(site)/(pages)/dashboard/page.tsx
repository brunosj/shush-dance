import { Reveal } from '@/app/_components/ui/Reveal';

import { DashboardClient } from './page.client';

export const metadata = {
  title: 'Sales Dashboard',
};

export default function DashboardPage() {
  return (
    <main className="page-pad site-gutter container pb-16">
      <Reveal immediate variant="fadeUp">
        <DashboardClient />
      </Reveal>
    </main>
  );
}
