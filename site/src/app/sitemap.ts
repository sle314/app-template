import type { MetadataRoute } from "next";
import { PRIVACY } from "@/privacy/privacy-page.helpers";
import { metadataBase } from "@/shared/site-url";

const PAGES = ["/", PRIVACY];

/** Empty until SITE_URL is set: a sitemap lists full addresses, and guessing the host would
 * send crawlers to a preview deployment's. */
export default function sitemap(): MetadataRoute.Sitemap {
  return metadataBase ? PAGES.map((path) => ({ url: new URL(path, metadataBase).href })) : [];
}
