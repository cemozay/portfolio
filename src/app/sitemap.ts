import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { address, languages, paths } from "@/lib/addresses";

export default function sitemap(): MetadataRoute.Sitemap {
  return routing.locales.flatMap((locale) =>
    paths.map((path) => ({
      url: address(locale, path),
      alternates: { languages: languages(path) },
    })),
  );
}
