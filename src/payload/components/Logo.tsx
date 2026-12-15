'use client';

import React from 'react';

import useTheme from '../hooks/useTheme';

const Logo = () => {
  const theme = useTheme();
  const logoSrc =
    theme === 'dark' ? `/SHUSH_logo_SVG_white.svg` : `/SHUSH_logo_SVG.svg`;

  return (
    <div className="logo" style={{ width: '100%' }}>
      {/* Payload admin graphics; next/image is not available in this bundle */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoSrc}
        alt="SHUSH"
        style={{
          display: 'block',
          width: '100%',
          maxWidth: '380px',
          height: 'auto',
          maxHeight: '280px',
          margin: '0 auto',
        }}
      />
    </div>
  );
};

export default Logo;
