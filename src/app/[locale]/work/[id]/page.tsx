import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import ProjectPage from "@/components/ProjectPage";
import SceneCanvas from "@/components/SceneCanvas";
import { appIds, site, type AppId } from "@/data/site";
import { pageMetadata } from "@/lib/addresses";
import { pageLocale } from "@/lib/locale";

type Props = { params: Promise<{ locale: string; id: string }> };

export const generateStaticParams = () => appIds.map((id) => ({ id }));

async function projectId(params: Props["params"]): Promise<AppId> {
  const { id } = await params;
  return appIds.find((known) => known === id) ?? notFound();
}

export async function generateMetadata({ params }: Props) {
  const locale = await pageLocale(params);
  const id = await projectId(params);
  const t = await getTranslations({ locale });
  return pageMetadata({
    locale,
    path: `/work/${id}`,
    title: `${t(`windows.${id}`)} | ${site.name}`,
    description: t(`projects.${id}.short`),
  });
}

export default async function Page({ params }: Props) {
  await pageLocale(params);
  const id = await projectId(params);

  return (
    <SceneCanvas app={id}>
      <ProjectPage id={id} />
    </SceneCanvas>
  );
}
