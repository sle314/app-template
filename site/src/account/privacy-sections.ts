import { getTranslations } from "next-intl/server";
import { signInOn } from "@/account/sign-in-settings";
import type { PrivacySectionView } from "@/privacy/privacy-page.helpers";

/** What signing in keeps, for the privacy page while sign-in is on. The page itself is served
 * with sign-in off too: Google's consent screen needs it before sign-in can go live. */
export async function accountPrivacySections(): Promise<PrivacySectionView[]> {
  if (!signInOn()) return [];
  const t = await getTranslations("accountPrivacy");
  return [
    { key: "signIn", title: t("title"), text: t("text") },
    { key: "cookies", title: t("cookiesTitle"), text: t("cookiesText") },
  ];
}
