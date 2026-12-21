import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import styles from "./not-found.module.css";

export default function NotFound() {
  const t = useTranslations("notFound");

  return (
    <main className={styles.page}>
      <h1>404</h1>
      <p>{t("text")}</p>
      <Link href="/">{t("home")}</Link>
    </main>
  );
}
