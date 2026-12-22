import { useTranslations } from "next-intl";
import Image from "next/image";
import { appIds, projects, type AppId } from "@/data/site";
import { Link } from "@/i18n/navigation";
import { PhoneButtons } from "./PhoneScreens";
import ProjectLinks from "./ProjectLinks";
import styles from "./ProjectPage.module.css";
import Still from "./Still";
import Window from "./Window";

export default function ProjectPage({ id }: { id: AppId }) {
  const t = useTranslations("projects");
  const names = useTranslations("windows");
  const { tech, shots } = projects[id];
  const role = t(`${id}.role`);
  const lines: string[] = t.raw(`${id}.screens`);
  const next = appIds[(appIds.indexOf(id) + 1) % appIds.length];

  return (
    <main className={styles.page}>
      <section className={styles.top} data-backdrop>
        <Still name={`phone-${id}`} />
        <div className={styles.text}>
          <h1>{names(id)}</h1>
          <Window title={names(id)} decorative>
            <div className={styles.details}>
              <p>{t(`${id}.short`)}</p>
              <p>{t(`${id}.long`)}</p>
              {role && (
                <>
                  <h2>{t("role")}</h2>
                  <p>{role}</p>
                </>
              )}
              {tech.length > 0 && (
                <p className={styles.tech}>{tech.join(", ")}</p>
              )}
              <PhoneButtons id={id} />
              <div className={styles.links}>
                <ProjectLinks id={id} />
              </div>
            </div>
          </Window>
        </div>
      </section>
      {shots.length > 0 && (
        <ul className={styles.shots}>
          {shots.map((src, i) => (
            <li key={src}>
              <Image
                src={src}
                alt=""
                width={540}
                height={1170}
                sizes="(max-width: 760px) 60vw, 300px"
              />
              <p>{lines[i]}</p>
            </li>
          ))}
        </ul>
      )}
      <Link href={`/work/${next}`} className={styles.next} data-blink>
        {t("next", { name: names(next) })}
      </Link>
    </main>
  );
}
