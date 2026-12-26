import type { Translate } from "@/i18n/index";
import { addressFromEnv } from "@/shared/site-url";

type Part = "kept" | "hosting";
type PrivacyText = Translate<`${Part | "contact"}.${"title" | "text"}` | "contact.link">;

export interface PrivacySectionView {
  key: string;
  title: string;
  text: string;
}

export const PRIVACY = "/privacy";
const CONTACT_PROTOCOLS = ["http:", "https:", "mailto:"];

/** The privacy page's sections, in order: what the site keeps, what each feature that keeps
 * more adds, hosting, then how to ask about it when a contact is set. */
export function privacyPageView(
  t: PrivacyText,
  {
    featureSections = [],
    contactUrl,
  }: { featureSections?: PrivacySectionView[]; contactUrl: string | undefined },
) {
  const contactHref = addressFromEnv(contactUrl, {
    protocols: CONTACT_PROTOCOLS,
    invalidEvent: "privacy_contact_url_invalid",
  })?.href;
  const part = (key: Part) => ({ key, title: t(`${key}.title`), text: t(`${key}.text`) });
  return {
    sections: [part("kept"), ...featureSections, part("hosting")],
    contact: contactHref
      ? {
          title: t("contact.title"),
          text: t("contact.text"),
          link: t("contact.link"),
          href: contactHref,
        }
      : null,
  };
}
