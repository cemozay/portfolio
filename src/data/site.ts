// Facts that don't translate. The words that go with them are in locales/*.json,
// matched by id.

export type AppId = "frames" | "wappi";
export type JobId =
  "frames" | "ugilo" | "workcube" | "ytu" | "ieee" | "saintBenoit";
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
    live: true,
    tech: ["React Native", "Expo", "Next.js", "TypeScript", "Firebase"],
    shots: [
      "/images/frames/review.webp",
      "/images/frames/friends.webp",
      "/images/frames/diary.webp",
      "/images/frames/lists.webp",
    ],
    links: {
      appStore: "https://apps.apple.com/app/id6793526147",
      googlePlay:
        "https://play.google.com/store/apps/details?id=com.frames.social",
      web: "https://frames.is",
    },
    standIns: [],
  },
  wappi: {
    id: "wappi",
    live: true,
    tech: ["React Native", "Redux"],
    shots: [
      "/images/wappi/calendar.webp",
      "/images/wappi/requests.webp",
      "/images/wappi/warehouse.webp",
      "/images/wappi/directory.webp",
    ],
    links: {
      appStore: "https://apps.apple.com/tr/app/workcube-wappi/id6757203317",
      googlePlay:
        "https://play.google.com/store/apps/details?id=com.ugilo.workcubewappi",
    },
    standIns: [],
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
  { id: "frames", from: "2023", to: null },
  { id: "ugilo", from: "2024", to: null },
  { id: "workcube", from: "2022", to: "2026" },
  { id: "ytu", from: "2021", to: "2025" },
  { id: "ieee", from: "2021", to: "2024" },
  { id: "saintBenoit", from: "2016", to: "2021" },
];

/** Each skill, and the apps or places it was used for. */
export const skills: Record<
  "web" | "mobile" | "server" | "tools",
  Record<string, (AppId | JobId)[]>
> = {
  web: {
    React: ["frames"],
    "Next.js": ["frames"],
    TypeScript: ["frames"],
    "Tailwind CSS": ["frames"],
    "TanStack Query": ["frames"],
  },
  mobile: {
    "React Native": ["frames", "wappi"],
    Expo: ["frames", "wappi"],
    Reanimated: ["frames", "wappi"],
    Zustand: ["frames"],
    Redux: ["wappi"],
  },
  server: {
    "Node.js": ["frames"],
    Firebase: ["frames"],
    PostgreSQL: ["workcube", "wappi"],
    MSSQL: ["workcube", "wappi"],
  },
  tools: {
    Git: ["frames", "wappi"],
    "GitHub Actions": ["frames"],
    EAS: ["frames"],
    Vercel: ["frames"],
    Sentry: ["frames"],
    PostHog: ["frames"],
  },
};

export const spoken: {
  id: "tr" | "en" | "fr";
  level: "native" | "C1" | "B2";
}[] = [
  { id: "tr", level: "native" },
  { id: "en", level: "C1" },
  { id: "fr", level: "B2" },
];
