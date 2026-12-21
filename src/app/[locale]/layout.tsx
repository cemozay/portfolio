import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import Layout from "@/components/layout/Layout";
import { routing } from "@/i18n/routing";
import "../globals.css";

export const metadata: Metadata = {
  title: "Yunus Cem Özay",
  description:
    "Modern web applications with a retro twist. Full stack developer passionate about clean code and pixel-perfect designs.",
  keywords: [
    "portfolio",
    "developer",
    "react",
    "nextjs",
    "typescript",
    "retro",
    "pixel art",
  ],
  authors: [{ name: "Yunus Cem Özay" }],
  creator: "Yunus Cem Özay",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon0.svg", type: "image/svg+xml" },
      { url: "/icon1.png", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png" }],
  },
  appleWebApp: {
    title: "Yunus Cem Özay",
  },
  openGraph: {
    type: "website",
    url: "https://cemozay.com",
    title: "Yunus Cem Özay",
    description:
      "Modern web applications with a retro twist. Full stack developer passionate about clean code and pixel-perfect designs.",
    siteName: "Yunus Cem Özay",
  },
  twitter: {
    card: "summary_large_image",
    title: "Yunus Cem Özay",
    description:
      "Modern web applications with a retro twist. Full stack developer passionate about clean code and pixel-perfect designs.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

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
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale} data-scroll-behavior="smooth">
      <body className="antialiased">
        <NextIntlClientProvider>
          <Layout>{children}</Layout>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
