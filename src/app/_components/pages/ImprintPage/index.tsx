'use client';

import React from 'react';

import RenderBlocks from '@/app/_components/cms/Blocks';
import { RichText } from '@/app/_components/cms/RichText';
import { Reveal } from '@/app/_components/ui/Reveal';
import { Page } from '@/payload/payload-types';

interface ImprintPageProps {
  data: {
    page: { data: Page | null | undefined };
  };
}

const ImprintPage: React.FC<ImprintPageProps> = ({ data }) => {
  const { page } = data;

  if (!page) {
    return <p>Loading...</p>;
  }

  return (
    <article className="container layout site-gutter relative overflow-hidden">
      <div className="mx-auto w-full min-w-0 max-w-full md:max-w-[70%]">
        <Reveal variant="fadeUp">
          <RichText content={page.data.content} className="richText" />
        </Reveal>
        <Reveal className="mt-8" delay={0.08} variant="fadeUp">
          <RenderBlocks blocks={page.data.layout} />
        </Reveal>
      </div>
    </article>
  );
};

export default ImprintPage;
