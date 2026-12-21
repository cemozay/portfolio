import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
import styles from "./Header.module.css";

export default function Header() {
  const t = useTranslations("nav");

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.home} translate="no">
        YCÖ
      </Link>
      <Link href={{ pathname: "/", hash: "work" }}>{t("work")}</Link>
      <Link href={{ pathname: "/", hash: "about" }}>{t("about")}</Link>
      <LanguageSwitcher />
    </header>
  );
}
