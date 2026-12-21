import { useTranslations } from "next-intl";
import { appIds } from "@/data/site";
import ProjectWindow from "./ProjectWindow";
import Still from "./Still";
import styles from "./Work.module.css";

export default function Work() {
  const t = useTranslations("nav");

  return (
    <section id="work" className={styles.work}>
      <h2>{t("work")}</h2>
      {appIds.map((id) => (
        <div key={id} className={styles.project}>
          <ProjectWindow id={id} className={styles.window} />
          <Still name={`phone-${id}`} placed={false} />
        </div>
      ))}
    </section>
  );
}
