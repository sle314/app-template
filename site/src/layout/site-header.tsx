import { getTranslations } from "next-intl/server";
import { AccountMenu } from "@/account/account-menu";
import { signInOn } from "@/account/sign-in-settings";
import { SiteHeaderBar, SiteHeaderRow, SiteNameLink } from "@/layout/site-header.style";
import { ThemeToggle } from "@/layout/theme-toggle";

export async function SiteHeader() {
  const t = await getTranslations("site");
  // Read while the header renders: at build time for a prerendered page.
  const signIn = signInOn();
  return (
    <SiteHeaderBar>
      <SiteHeaderRow>
        <SiteNameLink href="/">{t("name")}</SiteNameLink>
        <ThemeToggle />
        {signIn ? <AccountMenu /> : null}
      </SiteHeaderRow>
    </SiteHeaderBar>
  );
}
