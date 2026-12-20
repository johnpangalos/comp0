// One formatter per fixed label style and locale. Bound the cache across
// locales so long-lived servers never retain one entry per request.
const formats = new Map<string, Intl.DateTimeFormat>();

export function dateFormat(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify([locale, options]);
  const existing = formats.get(key);
  if (existing) return existing;
  const formatter = new Intl.DateTimeFormat(locale, options);
  if (formats.size >= 32) formats.clear();
  formats.set(key, formatter);
  return formatter;
}
