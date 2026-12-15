import type { FieldHook } from 'payload';

const format = (val: string): string =>
  val
    .replace(/ /g, '-')
    .replace(/[^\w-]+/g, '')
    .toLowerCase();

function datePrefix(showDate: unknown): string | null {
  if (typeof showDate !== 'string' || !showDate.trim()) return null;
  const day = showDate.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
}

/** Auto slug: `yyyy-mm-dd-title` on create when slug is left empty. */
const formatShowSlug: FieldHook = ({ operation, value, originalDoc, data }) => {
  if (typeof value === 'string' && value.trim() !== '') {
    return format(value);
  }

  if (operation === 'create') {
    const title =
      (typeof data?.title === 'string' ? data.title : null) ??
      (typeof originalDoc?.title === 'string' ? originalDoc.title : null);
    const showDate = data?.showDate ?? originalDoc?.showDate;
    const prefix = datePrefix(showDate);

    if (prefix && title?.trim()) {
      return format(`${prefix} ${title.trim()}`);
    }
  }

  return value;
};

export default formatShowSlug;
