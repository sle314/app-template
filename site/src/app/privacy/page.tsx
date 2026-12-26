import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { accountPrivacySections } from "@/account";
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

export default async function PrivacyPage() {
  const t = await getTranslations("privacy");
  const view = privacyPageView(t, {
    featureSections: await accountPrivacySections(),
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
