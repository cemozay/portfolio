import { useTranslations } from "next-intl";
import { useMemo } from "react";
import type { AppId } from "@/data/site";
import type { ScreenText } from "@/scene/os";

/** The words drawn on the computer's screen, in the visitor's language. */
export function useScreenText(): ScreenText {
  const t = useTranslations();

  return useMemo(
    () => ({
      titles: { frames: t("windows.frames"), wappi: t("windows.wappi") },
      about: t("nav.about"),
      me: t.raw("screen.me"),
      copying: (app: AppId) =>
        t
          .raw("screen.copying")
          .map((line: string) => line.replace("{app}", t(`windows.${app}`))),
    }),
    [t],
  );
}
