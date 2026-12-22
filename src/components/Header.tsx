import { useTranslations } from "next-intl";
import Image from "next/image";
import { site } from "@/data/site";
import { Link } from "@/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
import styles from "./Header.module.css";

export default function Header() {
  const t = useTranslations("nav");

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.home}>
        <Image
          src="/images/logo.webp"
          alt={site.name}
          width={445}
          height={200}
          priority
          unoptimized
        />
      </Link>
      <Link href={{ pathname: "/", hash: "work" }}>{t("work")}</Link>
      <Link href={{ pathname: "/", hash: "about" }}>{t("about")}</Link>
      <LanguageSwitcher />
    </header>
  );
}
