import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { clientMessages } from "@/i18n";
import { RootBody, RootHtml, RootMain, SkipLink } from "@/layout/root.style";
import { SiteFooter } from "@/layout/site-footer";
import { SiteHeader } from "@/layout/site-header";
import { ThemeScript } from "@/layout/theme-script";
import { imageBase } from "@/shared/site-url";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("site");
  return {
    metadataBase: imageBase,
    title: { default: t("name"), template: `%s · ${t("name")}` },
    description: t("description"),
    openGraph: { siteName: t("name"), type: "website", description: t("description") },
  };
}

// Copies of --background in globals.css; change both together.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("site");
  const messages = clientMessages(await getMessages());
  return (
    <RootHtml sans={GeistSans} mono={GeistMono}>
      <head>
        <ThemeScript />
      </head>
      <RootBody>
        <SkipLink>{t("skipToContent")}</SkipLink>
        <NextIntlClientProvider messages={messages}>
          <SiteHeader />
          <RootMain>{children}</RootMain>
          <SiteFooter />
        </NextIntlClientProvider>
      </RootBody>
    </RootHtml>
  );
}
