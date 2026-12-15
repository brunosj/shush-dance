'use client';

import React from 'react';

import { Page } from '../../../payload/payload-types';
import RenderBlocks from '../Blocks';
import { Reveal } from '../Reveal';
import { RichText } from '../RichText';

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
      <Reveal variant="fadeUp">
        <RichText content={page.data.content} className="richText" />
      </Reveal>
      <Reveal className="mt-8" delay={0.08} variant="fadeUp">
        <RenderBlocks blocks={page.data.layout} />
      </Reveal>
    </article>
  );
};

export default ImprintPage;
