import { getTranslations } from "next-intl/server";
import { Counter } from "@/home/counter";
import { HomeBody, HomeSection, HomeTitle } from "@/home/home-page.style";

export default async function HomePage() {
  const t = await getTranslations("home");
  return (
    <HomeSection>
      <HomeTitle>{t("title")}</HomeTitle>
      <HomeBody>{t("body")}</HomeBody>
      <Counter />
    </HomeSection>
  );
}
