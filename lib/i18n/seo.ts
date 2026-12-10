import { defaultLocale, localeMeta, localePath, locales } from "./config";

/** hreflang untuk sebuah path (tanpa prefix bahasa), mis. "/projects/x" */
export function languageAlternates(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((l) => [localeMeta[l].html, localePath(l, path)])),
    "x-default": localePath(defaultLocale, path),
  };
}
