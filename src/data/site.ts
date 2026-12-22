// Facts that don't translate. The words that go with them are in locales/*.json,
// matched by id.

export type AppId = "frames" | "wappi";
export type JobId = "workcube" | "ytu" | "ieee" | "saintBenoit";
export type LinkKind = "appStore" | "googlePlay" | "web";

export const site = {
  name: "Yunus Cem Özay",
  url: "https://cemozay.com",
  linkedin: "https://www.linkedin.com/in/yunuscemozay",
  github: "https://github.com/cemozay",
};

export interface Project {
  id: AppId;
  /** Off until the app can be downloaded. Hides its links. */
  live: boolean;
  tech: string[];
  /** Whole screenshots, as paths under /public, in the order of the lines in
   * locales/*.json (projects.<id>.screens). The phone shows drawings until then. */
  shots: string[];
  links: Partial<Record<LinkKind, string>>;
  /** Parts still waiting for the real thing. Must be empty before going live. */
  standIns: string[];
}

export const projects: Record<AppId, Project> = {
  frames: {
    id: "frames",
    live: false,
    tech: ["React Native", "Expo", "Next.js", "TypeScript", "Firebase"],
    shots: [
      "/images/frames/friends.webp",
      "/images/frames/review.webp",
      "/images/frames/diary.webp",
      "/images/frames/lists.webp",
    ],
    links: {
      appStore: "https://apps.apple.com/app/id6793526147",
      googlePlay:
        "https://play.google.com/store/apps/details?id=com.frames.social",
      web: "https://frames.is",
    },
    standIns: ["role"],
  },
  wappi: {
    id: "wappi",
    live: true,
    tech: ["React Native"],
    shots: [
      "/images/wappi/warehouse.webp",
      "/images/wappi/requests.webp",
      "/images/wappi/calendar.webp",
      "/images/wappi/directory.webp",
    ],
    links: {
      appStore: "https://apps.apple.com/tr/app/workcube-wappi/id6757203317",
      googlePlay:
        "https://play.google.com/store/apps/details?id=com.ugilo.workcubewappi",
    },
    standIns: ["role"],
  },
};

export const appIds: AppId[] = ["frames", "wappi"];

export function visibleLinks({ live, links }: Project) {
  if (!live) return [];
  return (Object.entries(links) as [LinkKind, string][]).map(
    ([kind, href]) => ({ kind, href }),
  );
}

/** `to: null` means it is still going on. */
export const jobs: { id: JobId; from: string; to: string | null }[] = [
  { id: "workcube", from: "2022", to: null },
  { id: "ytu", from: "2021", to: null },
  { id: "ieee", from: "2021", to: "2024" },
  { id: "saintBenoit", from: "2016", to: "2021" },
];

export const skills = {
  web: ["React", "Next.js", "Vue.js", "TypeScript"],
  mobile: ["React Native", "Expo", "Unity"],
  server: ["Node.js", "ColdFusion", "MSSQL", "PostgreSQL", "Firebase"],
  tools: ["Git", "Docker", "n8n"],
};

export const spoken: {
  id: "tr" | "en" | "fr";
  level: "native" | "C1" | "B2";
}[] = [
  { id: "tr", level: "native" },
  { id: "en", level: "C1" },
  { id: "fr", level: "B2" },
];
