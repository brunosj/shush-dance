'use client';

import { useFormFields } from '@payloadcms/ui';
import type { UIFieldClientComponent } from 'payload';
import React from 'react';

const ShowEmbedPreview: UIFieldClientComponent = () => {
  const embedUrl = useFormFields(([fields]) => {
    const value = fields.embedUrl?.value;
    return typeof value === 'string' ? value : '';
  });

  if (!embedUrl) {
    return (
      <p className="field-description">
        Save with a valid SoundCloud or Mixcloud URL to preview playback here.
      </p>
    );
  }

  return (
    <div style={{ marginTop: '0.5rem' }}>
      <iframe
        title="Show preview"
        width="100%"
        height="166"
        scrolling="no"
        frameBorder="no"
        allow="autoplay"
        src={embedUrl}
      />
    </div>
  );
};

export default ShowEmbedPreview;
