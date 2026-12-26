const WEB = ["http:", "https:"];

/** Reads an address set in the environment; undefined when unset, and a warning rather than a
 * thrown error when it isn't one of `protocols`, which would otherwise break every page. */
export function addressFromEnv(
  value: string | undefined,
  { protocols = WEB, invalidEvent = "site_url_invalid" } = {},
): URL | undefined {
  if (!value) return undefined;
  const url = URL.parse(value);
  if (url && protocols.includes(url.protocol)) return url;
  console.warn(invalidEvent, { value });
  return undefined;
}

/** The site's public address, for absolute links in page metadata; unset, Next uses its own host. */
export const metadataBase = addressFromEnv(process.env.SITE_URL);

/** What the root layout hands Next to resolve share images by: the dev server's own address
 * when there is no public one, rather than Next guessing it and warning on every page. */
export const imageBase =
  metadataBase ??
  (process.env.NODE_ENV === "development"
    ? new URL(`http://localhost:${process.env.PORT ?? 3000}`)
    : undefined);
