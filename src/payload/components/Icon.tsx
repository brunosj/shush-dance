'use client';

import React from 'react';

import useTheme from '../hooks/useTheme';

const Icon = () => {
  const theme = useTheme();
  const logoSrc =
    theme === 'dark' ? `/SHUSH_logo_SVG_white.svg` : `/SHUSH_logo_SVG.svg`;

  return (
    <div className="icon" style={{ lineHeight: 0 }}>
      {/* Payload admin graphics; next/image is not available in this bundle */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoSrc}
        alt="SHUSH"
        style={{
          display: 'block',
          width: 'auto',
          height: '22px',
          maxHeight: '22px',
          margin: '0 auto',
        }}
      />
    </div>
  );
};

export default Icon;
