import { getTranslations } from "next-intl/server";
import { HeaderAccount } from "@/account";
import { SiteHeaderBar, SiteHeaderRow, SiteNameLink } from "@/layout/site-header.style";
import { ThemeToggle } from "@/layout/theme-toggle";

export async function SiteHeader() {
  const t = await getTranslations("site");
  return (
    <SiteHeaderBar>
      <SiteHeaderRow>
        <SiteNameLink href="/">{t("name")}</SiteNameLink>
        <ThemeToggle />
        <HeaderAccount />
      </SiteHeaderRow>
    </SiteHeaderBar>
  );
}
