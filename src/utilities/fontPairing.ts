const BODY_KEYS = [
  'roboto-mono',
  'plus-jakarta',
  'familjen',
  'bricolage',
] as const;
const DISPLAY_KEYS = [
  'editorial',
  'familjen',
  'plus-jakarta',
  'bricolage',
] as const;

export type FontBodyKey = (typeof BODY_KEYS)[number];
export type FontDisplayKey = (typeof DISPLAY_KEYS)[number];

function pick<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  if (value && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }
  return fallback;
}

export function resolveFontPairing(): {
  body: FontBodyKey;
  display: FontDisplayKey;
} {
  return {
    body: pick(process.env.NEXT_PUBLIC_FONT_BODY, BODY_KEYS, 'roboto-mono'),
    display: pick(
      process.env.NEXT_PUBLIC_FONT_DISPLAY,
      DISPLAY_KEYS,
      'plus-jakarta',
    ),
  };
}
