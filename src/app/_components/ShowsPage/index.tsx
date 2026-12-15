import React from 'react';

import type { Page, Show } from '../../../payload/payload-types';
import { Reveal } from '../Reveal';
import { RichText } from '../RichText';
import ShowsPlayer from '../ShowsPlayer';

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
    <article className="container layout relative">
      {page.content ? (
        <Reveal variant="fadeUp" className="mb-8 max-w-2xl">
          <RichText content={page.content} className="richTextSmallP" />
        </Reveal>
      ) : null}

      <ShowsPlayer shows={shows} />
    </article>
  );
};

export default ShowsPage;
