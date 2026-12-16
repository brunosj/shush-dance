'use client';

import React from 'react';

import RenderBlocks from '@/app/_components/cms/Blocks';
import { RichText } from '@/app/_components/cms/RichText';
import { Reveal } from '@/app/_components/ui/Reveal';
import { Page } from '@/payload/payload-types';

interface ContentPageProps {
  data: {
    page: { data: Page | null | undefined };
  };
}

const ContentPage: React.FC<ContentPageProps> = ({ data }) => {
  const { page } = data;

  if (!page?.data) {
    return <p>Loading...</p>;
  }

  return (
    <article className="container layout site-gutter relative overflow-hidden">
      <Reveal variant="fadeUp">
        <RichText
          content={page.data.content}
          className="richText richTextManifesto font-display"
        />
      </Reveal>
      <Reveal className="mt-8" delay={0.08} variant="fadeUp">
        <RenderBlocks blocks={page.data.layout} />
      </Reveal>
    </article>
  );
};

export default ContentPage;
