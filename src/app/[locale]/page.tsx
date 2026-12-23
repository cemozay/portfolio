import { getTranslations } from "next-intl/server";
import About from "@/components/About";
import Hero from "@/components/Hero";
import SceneCanvas from "@/components/SceneCanvas";
import Work from "@/components/Work";
import { site } from "@/data/site";
import { pageMetadata } from "@/lib/addresses";
import { pageLocale } from "@/lib/locale";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({
    locale,
    path: "",
    title: site.name,
    description: t("description"),
  });
}

export default async function HomePage({ params }: Props) {
  await pageLocale(params);

  return (
    <main>
      <SceneCanvas>
        <Hero />
        <Work />
        <About />
      </SceneCanvas>
    </main>
  );
}
