export function eventDateMetaParts(isoDate: string): {
  day: string;
  month: string;
  year: string;
} {
  const d = new Date(isoDate);
  return {
    day: d.toLocaleDateString('en-GB', { day: '2-digit', timeZone: 'UTC' }),
    month: d
      .toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
      .toUpperCase(),
    year: d.toLocaleDateString('en-GB', { year: 'numeric', timeZone: 'UTC' }),
  };
}

/** Shared catalog-meta line for events, shows, and other board listings. */
export function formatCatalogMetaDate(
  isoDate: string,
  options?: { time?: string | null; includeTime?: boolean },
): string {
  const { day, month, year } = eventDateMetaParts(isoDate);
  let line = `${day} ${month} ${year}`;
  const time = options?.time?.trim();
  if (options?.includeTime && time) {
    line += ` · ${time}`;
  }
  return line;
}
