import { useTranslations } from "next-intl";
import { site } from "@/data/site";
import ComputerButtons from "./ComputerButtons";
import Still from "./Still";
import styles from "./Hero.module.css";

export default function Hero() {
  const t = useTranslations("hero");

  return (
    <section className={styles.hero} data-backdrop>
      <Still name="computer" />
      <div className={styles.text}>
        <h1>
          <span className={styles.name}>{site.name}</span>
          {/* The same name, typed letter by letter. */}
          <span aria-hidden="true">
            {[...site.name].map((letter, i) => (
              <span key={i} style={{ "--i": i } as React.CSSProperties}>
                {letter}
              </span>
            ))}
          </span>
        </h1>
        <p>{t("text")}</p>
        <ComputerButtons />
      </div>
    </section>
  );
}
