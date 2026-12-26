const WEB = ["http:", "https:"];

/** Reads an address set in the environment; undefined when unset, and a warning rather than a
 * thrown error when it isn't one of `protocols`, which would otherwise break every page. */
export function siteAddress(
  value: string | undefined,
  invalidEvent = "site_url_invalid",
  protocols = WEB,
): URL | undefined {
  if (!value) return undefined;
  const url = URL.parse(value);
  if (url && protocols.includes(url.protocol)) return url;
  console.warn(invalidEvent, { value });
  return undefined;
}

/** The site's public address, for absolute links in page metadata; unset, Next uses its own host. */
export const metadataBase = siteAddress(process.env.SITE_URL);
