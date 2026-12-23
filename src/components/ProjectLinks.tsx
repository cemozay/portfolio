import { useTranslations } from "next-intl";
import { projects, visibleLinks, type AppId } from "@/data/site";

/** Where to get the app, or that it isn't out yet. */
export default function ProjectLinks({ id }: { id: AppId }) {
  const t = useTranslations("projects");
  const links = visibleLinks(projects[id]);

  if (!links.length) return <span>{t("soon")}</span>;
  return links.map(({ kind, href }) => (
    <a key={kind} href={href}>
      {t(`links.${kind}`)}
    </a>
  ));
}
