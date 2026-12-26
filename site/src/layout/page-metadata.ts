import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Messages } from "@/i18n/messages";

type TitledNamespace = {
  [Namespace in keyof Messages]: Messages[Namespace] extends { title: string } ? Namespace : never;
}[keyof Messages];

/** A page's `generateMetadata`, titling it with the `title` of its message namespace. */
export const pageMetadata = (namespace: TitledNamespace) => async (): Promise<Metadata> => {
  const t = await getTranslations(namespace);
  return { title: t("title") };
};
