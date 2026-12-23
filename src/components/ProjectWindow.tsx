import { useTranslations } from "next-intl";
import { projects, type AppId } from "@/data/site";
import { Link } from "@/i18n/navigation";
import { PhoneScreens } from "./PhoneScreens";
import ProjectLinks from "./ProjectLinks";
import key from "./Key.module.css";
import styles from "./ProjectWindow.module.css";
import Typed from "./Typed";
import Window from "./Window";

export default function ProjectWindow({
  id,
  screen,
  onPick,
  className,
}: {
  id: AppId;
  /** The screen on the phone beside the window, if there is one. */
  screen?: number;
  /** Shows another of the app's screens. */
  onPick?: (screen: number) => void;
  className?: string;
}) {
  const t = useTranslations("projects");
  const name = useTranslations("windows")(id);
  const { tech } = projects[id];

  return (
    <Window id={`w-${id}`} title={name} decorative className={className}>
      <h3 className={styles.name}>
        <Typed>{name}</Typed>
      </h3>
      <p className={styles.text}>{t(`${id}.short`)}</p>
      {tech.length > 0 && (
        <p className={`${styles.text} ${styles.tech}`}>{tech.join(", ")}</p>
      )}
      <PhoneScreens id={id} at={screen} onPick={onPick} />
      <div className={styles.links}>
        <Link
          href={`/work/${id}`}
          className={key.key}
          data-blink
          aria-label={`${t("see")}: ${name}`}
        >
          {t("see")}
        </Link>
        <ProjectLinks id={id} />
      </div>
    </Window>
  );
}
