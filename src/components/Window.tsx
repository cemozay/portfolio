import styles from "./Window.module.css";

/** A window like the ones on the computer's screen. */
export default function Window({
  id,
  title,
  decorative = false,
  className = "",
  children,
}: {
  id?: string;
  title: string;
  /** The content has its own heading, so the title bar is only for show. */
  decorative?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <article id={id} className={`${styles.window} ${className}`}>
      {decorative ? (
        <div className={styles.bar} aria-hidden="true">
          {title}
        </div>
      ) : (
        <h3 className={styles.bar}>{title}</h3>
      )}
      <div className={styles.body}>{children}</div>
    </article>
  );
}
