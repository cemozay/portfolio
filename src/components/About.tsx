import { useTranslations } from "next-intl";
import Image from "next/image";
import { jobs, projects, site, skills, spoken } from "@/data/site";
import key from "./Key.module.css";
import styles from "./About.module.css";
import DottedPicture from "./DottedPicture";
import PrintedRows from "./PrintedRows";
import Typed from "./Typed";
import Window from "./Window";
import Wire from "./Wire";

export default function About() {
  const t = useTranslations("about");
  const windows = useTranslations("windows");
  const contact = useTranslations("contact");
  const nav = useTranslations("nav");
  const groups = Object.keys(skills) as (keyof typeof skills)[];
  const nameOf = (id: keyof typeof projects | (typeof jobs)[number]["id"]) =>
    id in projects
      ? windows(id as keyof typeof projects)
      : t(`jobs.${id as (typeof jobs)[number]["id"]}.name`);

  return (
    <section id="about" className={styles.about} tabIndex={-1}>
      <div className={styles.menu}>
        <h2>
          <Typed>{nav("about")}</Typed>
        </h2>
      </div>
      <div className={styles.desktop}>
        <div className={styles.column}>
          <Window title={windows("me")}>
            <div className={styles.me}>
              <DottedPicture>
                <Image
                  src="/images/portrait-large.jpg"
                  alt={site.name}
                  width={1200}
                  height={1200}
                  sizes="(max-width: 520px) 90vw, (min-width: 1600px) 27vw, 340px"
                />
              </DottedPicture>
              <p>{t("text")}</p>
            </div>
          </Window>
          <Window title={t("experience")}>
            <PrintedRows className={styles.jobs}>
              {jobs.map(({ id, from, to }) => (
                <li key={id}>
                  <b>{t(`jobs.${id}.name`)}</b>
                  <time>{`${from} – ${to ?? t("now")}`}</time>
                  <span>{t(`jobs.${id}.role`)}</span>
                </li>
              ))}
            </PrintedRows>
          </Window>
        </div>
        <div className={styles.column}>
          <Window title={t("skills")}>
            <dl className={styles.facts}>
              {groups.map((group) => (
                <div key={group}>
                  <dt>{t(`skillGroups.${group}`)}</dt>
                  {Object.entries(skills[group]).map(([skill, places]) => (
                    <dd key={skill}>
                      {skill}{" "}
                      <span className={styles.where}>
                        {places.map(nameOf).join(", ")}
                      </span>
                    </dd>
                  ))}
                </div>
              ))}
              <div>
                <dt>{t("spoken")}</dt>
                {spoken.map(({ id, level }) => (
                  <dd key={id}>
                    {t(`languages.${id}`)}{" "}
                    <span>
                      {level === "native" ? t("languages.native") : level}
                    </span>
                  </dd>
                ))}
              </div>
            </dl>
          </Window>
          <Window id="contact" title={contact("title")}>
            <div className={styles.contact}>
              <p>{contact("text")}</p>
              <Wire />
              <div>
                <a href={site.linkedin} rel="me" className={key.key} data-blink>
                  LinkedIn
                </a>
                <a
                  href={site.github}
                  rel="me"
                  className={`${key.key} ${key.light}`}
                >
                  GitHub
                </a>
              </div>
            </div>
          </Window>
        </div>
      </div>
    </section>
  );
}
