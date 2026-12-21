import { useTranslations } from "next-intl";
import { projects, type AppId } from "@/data/site";
import { Link } from "@/i18n/navigation";
import ProjectLinks from "./ProjectLinks";
import styles from "./ProjectWindow.module.css";
import Window from "./Window";

export default function ProjectWindow({
  id,
  className,
}: {
  id: AppId;
  className?: string;
}) {
  const t = useTranslations("projects");
  const name = useTranslations("windows")(id);
  const { tech } = projects[id];

  return (
    <Window id={`w-${id}`} title={name} decorative className={className}>
      <h3 className={styles.name}>{name}</h3>
      <p className={styles.text}>{t(`${id}.short`)}</p>
      {tech.length > 0 && (
        <p className={`${styles.text} ${styles.tech}`}>{tech.join(", ")}</p>
      )}
      <div className={styles.links}>
        <Link
          href={`/work/${id}`}
          className={styles.main}
          aria-label={`${t("see")}: ${name}`}
        >
          {t("see")}
        </Link>
        <ProjectLinks id={id} />
      </div>
    </Window>
  );
}
