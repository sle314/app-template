import { getTranslations } from "next-intl/server";
import { FooterLink, FooterLinks, SiteFooterBar } from "@/layout/site-footer.style";
import { PRIVACY } from "@/privacy/privacy-page.helpers";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  return (
    <SiteFooterBar>
      <FooterLinks label={t("label")}>
        <FooterLink href={PRIVACY}>{t("privacy")}</FooterLink>
      </FooterLinks>
    </SiteFooterBar>
  );
}
