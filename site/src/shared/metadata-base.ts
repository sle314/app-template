/** The site's public address; undefined, so Next uses its own host, when unset or not http(s). */
export function parseSiteUrl(value: string | undefined): URL | undefined {
  if (!value) return undefined;
  const url = URL.parse(value);
  if (url?.protocol === "http:" || url?.protocol === "https:") return url;
  // Warned rather than thrown: a bad value would otherwise break every page's metadata.
  console.warn("site_url_invalid", { value });
  return undefined;
}

/** For absolute links in page metadata. */
export const metadataBase = parseSiteUrl(process.env.SITE_URL);
