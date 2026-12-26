import type { Translate } from "@/i18n/index";
import { siteAddress } from "@/shared/site-url";

type Part = "kept" | "hosting";
type PrivacyText = Translate<
  | `${Part | "contact"}.${"title" | "text"}`
  | "contact.link"
  | `signIn.${"title" | "text" | "cookiesTitle" | "cookiesText"}`
>;

export const PRIVACY = "/privacy";
const CONTACT_PROTOCOLS = ["http:", "https:", "mailto:"];

/** The privacy page's sections, in order: the sign-in ones only while sign-in is on, then how
 * to ask about it when a contact is set. */
export function privacyPageView(
  t: PrivacyText,
  { signInOn, contactUrl }: { signInOn: boolean; contactUrl: string | undefined },
) {
  const contactHref = siteAddress(
    contactUrl,
    "privacy_contact_url_invalid",
    CONTACT_PROTOCOLS,
  )?.href;
  const part = (key: Part) => ({ key, title: t(`${key}.title`), text: t(`${key}.text`) });
  const signIn = [
    { key: "signIn", title: t("signIn.title"), text: t("signIn.text") },
    { key: "cookies", title: t("signIn.cookiesTitle"), text: t("signIn.cookiesText") },
  ];
  return {
    sections: [part("kept"), ...(signInOn ? signIn : []), part("hosting")],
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
