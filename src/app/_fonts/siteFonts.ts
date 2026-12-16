import localFont from 'next/font/local';

export const fontRobotoMono = localFont({
  src: '../_fonts/RobotoMono-VariableFont_wght.ttf',
  display: 'swap',
  variable: '--font-mono',
  weight: '100 700',
});

export const fontFamiljen = localFont({
  src: [
    {
      path: '../_fonts/FamiljenGrotesk-VariableFont_wght.ttf',
      weight: '100 900',
      style: 'normal',
    },
    {
      path: '../_fonts/FamiljenGrotesk-Italic-VariableFont_wght.ttf',
      weight: '100 900',
      style: 'italic',
    },
  ],
  display: 'swap',
  variable: '--font-familjen',
});

export const fontPlusJakarta = localFont({
  src: [
    {
      path: '../_fonts/PlusJakartaSans-VariableFont_wght.ttf',
      weight: '200 800',
      style: 'normal',
    },
    {
      path: '../_fonts/PlusJakartaSans-Italic-VariableFont_wght.ttf',
      weight: '200 800',
      style: 'italic',
    },
  ],
  display: 'swap',
  variable: '--font-plus-jakarta',
});

export const fontBricolage = localFont({
  src: '../_fonts/BricolageGrotesque-VariableFont_opsz,wdth,wght.ttf',
  display: 'swap',
  variable: '--font-bricolage',
  weight: '200 800',
});

export const fontEditorial = localFont({
  src: '../_fonts/EditorialNew-Regular.otf',
  display: 'swap',
  variable: '--font-editorial',
  weight: '400',
});

export const siteFontVariables = [
  fontRobotoMono.variable,
  fontFamiljen.variable,
  fontPlusJakarta.variable,
  fontBricolage.variable,
  fontEditorial.variable,
].join(' ');
