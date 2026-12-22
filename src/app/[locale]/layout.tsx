import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import Blink from "@/components/Blink";
import Header from "@/components/Header";
import Opening from "@/components/Opening";
import { site } from "@/data/site";
import { routing } from "@/i18n/routing";
import { pageLocale } from "@/lib/locale";
import "@fontsource/departure-mono/400.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-ext-400.css";
import "@fontsource/ibm-plex-sans/latin-ext-500.css";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.name,
  authors: [{ name: site.name }],
};

export const viewport: Viewport = { themeColor: "#1f0f0a" };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);

  return (
    <html lang={locale} data-scroll-behavior="smooth">
      <body>
        <NextIntlClientProvider>
          <Blink />
          <Header />
          {children}
          <Opening />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
