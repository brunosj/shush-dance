import React from 'react';

import { RichText } from '@/app/_components/cms/RichText';
import { hasRichText } from '@/app/_components/cms/RichText/hasRichText';
import ShowsPlayer from '@/app/_components/shows/ShowsPlayer';
import { Reveal } from '@/app/_components/ui/Reveal';
import type { Page, Show } from '@/payload/payload-types';

type PageOrLivePreview =
  | Page
  | { data?: Page | null; isLoading?: boolean }
  | null
  | undefined;

export interface ShowsPageProps {
  data: {
    page: PageOrLivePreview;
    shows?: Show[];
  };
}

function unwrapPage(page: PageOrLivePreview): Page | null {
  if (page == null) return null;
  if ('data' in page && !('title' in page)) {
    return page.data ?? null;
  }
  return page as Page;
}

const ShowsPage: React.FC<ShowsPageProps> = ({ data }) => {
  const page = unwrapPage(data.page);
  const shows = data.shows ?? [];

  if (!page) {
    return <p>Loading...</p>;
  }

  return (
    <article className="container shows-page site-gutter relative">
      {hasRichText(page.content) ? (
        <Reveal
          variant="fadeUp"
          className="mb-8 max-w-3xl [&_.payload-richtext>:last-child]:mb-0"
        >
          <RichText
            content={page.content}
            className="richText richTextManifesto font-display"
          />
        </Reveal>
      ) : null}

      <ShowsPlayer shows={shows} />
    </article>
  );
};

export default ShowsPage;
