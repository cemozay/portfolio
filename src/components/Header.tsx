import { useTranslations } from "next-intl";
import Image from "next/image";
import { site } from "@/data/site";
import LanguageSwitcher from "./LanguageSwitcher";
import PlaceLink from "./PlaceLink";
import styles from "./Header.module.css";

export default function Header() {
  const t = useTranslations("nav");

  return (
    <header className={styles.header}>
      <PlaceLink place="top" className={styles.home}>
        <Image
          src="/images/logo.webp"
          alt={site.name}
          width={445}
          height={200}
          priority
          unoptimized
        />
      </PlaceLink>
      <PlaceLink place="work">{t("work")}</PlaceLink>
      <PlaceLink place="about">{t("about")}</PlaceLink>
      <LanguageSwitcher />
    </header>
  );
}
