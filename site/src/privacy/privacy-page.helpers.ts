import type { Translate } from "@/i18n/index";

type Part = "kept" | "hosting";
type PrivacyText = Translate<
  | `${Part | "contact"}.${"title" | "text"}`
  | "contact.link"
  | `signIn.${"title" | "text" | "cookiesTitle" | "cookiesText"}`
>;

export const PRIVACY = "/privacy";

/** The privacy page's sections, in order: the sign-in ones only while sign-in is on, then how
 * to ask about it when a contact is set. */
export function privacyPageView(
  t: PrivacyText,
  { signInOn, contactUrl }: { signInOn: boolean; contactUrl: string | undefined },
) {
  const part = (key: Part) => ({ key, title: t(`${key}.title`), text: t(`${key}.text`) });
  const signIn = [
    { key: "signIn", title: t("signIn.title"), text: t("signIn.text") },
    { key: "cookies", title: t("signIn.cookiesTitle"), text: t("signIn.cookiesText") },
  ];
  return {
    sections: [part("kept"), ...(signInOn ? signIn : []), part("hosting")],
    contact: contactUrl
      ? {
          title: t("contact.title"),
          text: t("contact.text"),
          link: t("contact.link"),
          href: contactUrl,
        }
      : null,
  };
}
