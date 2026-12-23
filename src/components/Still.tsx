/* eslint-disable @next/next/no-img-element -- already small WebP files */
import { useLocale } from "next-intl";
import type { AppId } from "@/data/site";
import styles from "./Still.module.css";

/**
 * A photograph of a 3D object, made by scripts/stills.mjs. It shows until the
 * 3D is ready, and stays if there is none. `placed` puts it exactly where the
 * scene draws the object; otherwise it takes part in the layout.
 */
export default function Still({
  name,
  placed = true,
}: {
  name: "computer" | `phone-${AppId}`;
  placed?: boolean;
}) {
  const locale = useLocale();
  const folder = "/images/stills";
  const place = name === "computer" ? styles.computer : styles.phone;

  return (
    <picture
      className={`${styles.still} ${placed ? place : styles.loose}`}
      data-still={name}
      data-placed={placed || undefined}
    >
      {name === "computer" ? (
        <>
          <source
            media="(max-width: 759px)"
            srcSet={`${folder}/computer-narrow-${locale}.webp`}
          />
          <img
            src={`${folder}/computer-wide-${locale}.webp`}
            alt=""
            fetchPriority="high"
          />
        </>
      ) : (
        <img
          src={`${folder}/${name}.webp`}
          alt=""
          loading={placed ? "eager" : "lazy"}
        />
      )}
    </picture>
  );
}
