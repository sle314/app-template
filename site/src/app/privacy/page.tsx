import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { signInOn } from "@/account/sign-in-settings";
import { privacyPageView } from "@/privacy/privacy-page.helpers";
import {
  PrivacyContactLink,
  PrivacyHeading,
  PrivacyIntro,
  PrivacyPageBody,
  PrivacySection,
  PrivacyText,
  PrivacyTitle,
} from "@/privacy/privacy-page.style";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("privacy");
  return { title: t("title") };
}

/** What the site keeps about a visitor. Served with sign-in off too: Google's consent screen
 * needs the page before sign-in can go live. */
export default async function PrivacyPage() {
  const t = await getTranslations("privacy");
  const view = privacyPageView(t, {
    signInOn: signInOn(),
    contactUrl: process.env.PRIVACY_CONTACT_URL,
  });
  return (
    <PrivacyPageBody>
      <PrivacyTitle>{t("title")}</PrivacyTitle>
      <PrivacyIntro>{t("intro")}</PrivacyIntro>
      {view.sections.map((section) => (
        <PrivacySection key={section.key}>
          <PrivacyHeading>{section.title}</PrivacyHeading>
          <PrivacyText>{section.text}</PrivacyText>
        </PrivacySection>
      ))}
      {view.contact ? (
        <PrivacySection>
          <PrivacyHeading>{view.contact.title}</PrivacyHeading>
          <PrivacyText>{view.contact.text}</PrivacyText>
          <PrivacyContactLink href={view.contact.href}>{view.contact.link}</PrivacyContactLink>
        </PrivacySection>
      ) : null}
    </PrivacyPageBody>
  );
}
