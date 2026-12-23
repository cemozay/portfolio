import { useTranslations } from "next-intl";
import { site } from "@/data/site";
import key from "./Key.module.css";
import PlaceLink from "./PlaceLink";
import Still from "./Still";
import styles from "./Hero.module.css";

/** Words that are typed letter by letter on the first load; see the CSS. */
function Letters({ children }: { children: string }) {
  return (
    <>
      <span className={styles.aloud}>{children}</span>
      <span aria-hidden="true">
        {[...children].map((letter, i) => (
          <span key={i} style={{ "--i": i } as React.CSSProperties}>
            {letter}
          </span>
        ))}
      </span>
    </>
  );
}

export default function Hero() {
  const t = useTranslations("hero");

  return (
    <section className={styles.hero} data-backdrop>
      <Still name="computer" />
      <div className={styles.text}>
        <h1>
          <Letters>{site.name}</Letters>
        </h1>
        <p>
          <Letters>{t("text")}</Letters>
        </p>
        <div className={styles.buttons}>
          <PlaceLink place="work" plays="frames" className={key.key} data-blink>
            {t("work")}
          </PlaceLink>
          <PlaceLink
            place="about"
            className={`${key.key} ${key.light}`}
            data-blink
          >
            {t("about")}
          </PlaceLink>
        </div>
      </div>
    </section>
  );
}
