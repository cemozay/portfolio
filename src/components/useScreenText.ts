import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { jobs, projects } from "@/data/site";
import type { ScreenText } from "@/scene/os";

/** The words drawn on the computer's screen, in the visitor's language. */
export function useScreenText(): ScreenText {
  const t = useTranslations();

  return useMemo(() => {
    const dates = (id: string) => {
      const { from, to } = jobs.find((job) => job.id === id)!;
      return `${from}–${to ?? t("about.now")}`;
    };
    return {
      titles: {
        me: t("windows.me"),
        frames: t("windows.frames"),
        wappi: t("windows.wappi"),
        resume: t("windows.resume"),
      },
      color: t("screen.color"),
      me: t.raw("screen.me"),
      frames: t.raw("screen.frames"),
      wappi: t.raw("screen.wappi"),
      soon: projects.frames.live ? null : t("projects.soon"),
      stores: t("screen.stores"),
      copying: t.raw("screen.copying"),
      resume: [
        {
          name: t("about.jobs.workcube.name"),
          dates: dates("workcube"),
          role: t("screen.roles.workcube"),
        },
        {
          name: t("screen.ytu"),
          dates: dates("ytu"),
          role: t("screen.roles.ytu"),
        },
        {
          name: "Saint Benoît",
          dates: dates("saintBenoit"),
          role: t("screen.roles.saintBenoit"),
        },
      ],
    };
  }, [t]);
}
