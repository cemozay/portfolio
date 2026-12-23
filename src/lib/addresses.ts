import type { Metadata } from "next";
import { appIds, site } from "@/data/site";
import { routing, type Locale } from "@/i18n/routing";

/** Every page of the site, without its locale. */
export const paths = ["", ...appIds.map((id) => `/work/${id}`)];

export const address = (locale: Locale, path: string) =>
  `${site.url}/${locale}${path}`;

/** The same page in every language, for search engines. */
export const languages = (path: string) =>
  Object.fromEntries(routing.locales.map((l) => [l, address(l, path)]));

export function pageMetadata(o: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
}): Metadata {
  const url = address(o.locale, o.path);
  return {
    title: o.title,
    description: o.description,
    alternates: { canonical: url, languages: languages(o.path) },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: o.locale,
      title: o.title,
      description: o.description,
      url,
      images: [{ url: "/images/share.png", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}
