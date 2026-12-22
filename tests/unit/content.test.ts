import { describe, expect, test } from "vitest";
import { jobs, projects, skills, spoken, visibleLinks } from "@/data/site";
import { drawnScreens } from "@/scene/standin";
import en from "../../locales/en.json";
import tr from "../../locales/tr.json";

type Messages = typeof en;
const files = { en, tr: tr as Messages };

function flatten(value: unknown, path = ""): [string, unknown][] {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return [[path, value]];
  return Object.entries(value).flatMap(([key, child]) =>
    flatten(child, path ? `${path}.${key}` : key),
  );
}

const keys = (messages: unknown) =>
  flatten(messages)
    .map(([key]) => key)
    .sort();

describe.each(Object.entries(files))("%s text", (_, text) => {
  test("has the same keys as English", () => {
    expect(keys(text)).toEqual(keys(en));
  });

  test("is filled in everywhere except the roles Cem still has to write", () => {
    const empty = flatten(text)
      .filter(([, v]) => (Array.isArray(v) ? v.some((s) => !s) : !v))
      .map(([key]) => key)
      .filter((key) => !/^projects\.\w+\.role$/.test(key));
    expect(empty).toEqual([]);
  });

  test("covers every fact in the data file", () => {
    for (const { id } of jobs) expect(text.about.jobs[id].name).toBeTruthy();
    for (const id of Object.keys(skills) as (keyof typeof skills)[])
      expect(text.about.skillGroups[id]).toBeTruthy();
    for (const { id } of spoken) expect(text.about.languages[id]).toBeTruthy();
    for (const id of Object.keys(projects) as (keyof typeof projects)[])
      expect(text.projects[id].short).toBeTruthy();
  });

  // One letter is 14 px wide on the computer's 640 px screen.
  test("fits on the computer's screen", () => {
    const { windows, screen } = text;
    for (const label of Object.values(windows))
      expect(label.length, label).toBeLessThanOrEqual(7);
    for (const line of screen.me)
      expect(line.length, line).toBeLessThanOrEqual(14);
    // The copy window's letters are half as big again.
    for (const line of screen.copying)
      expect(line.length, line).toBeLessThanOrEqual(22);
    const wide = [
      ...screen.frames,
      ...screen.wappi,
      screen.stores,
      ...Object.values(screen.roles),
      text.projects.soon,
    ];
    for (const line of wide) expect(line.length, line).toBeLessThanOrEqual(33);
    const names = {
      workcube: text.about.jobs.workcube.name,
      ytu: screen.ytu,
      saintBenoit: "Saint Benoît",
    };
    for (const { id, from, to } of jobs) {
      if (id === "ieee") continue;
      const row = `${names[id]} ${from}–${to ?? text.about.now}`;
      expect(row.length, row).toBeLessThanOrEqual(32);
    }
  });
});

test("every screen on the phone has its line in both languages", () => {
  for (const { id, shots } of Object.values(projects))
    for (const text of Object.values(files)) {
      const { screens } = text.projects[id];
      expect(screens).toHaveLength(shots.length || drawnScreens[id].length);
      // Two lines at most in the project's window.
      for (const line of screens)
        expect(line.length, line).toBeLessThanOrEqual(60);
    }
});

test("Frames has no links until it is live", () => {
  expect(visibleLinks(projects.frames)).toEqual([]);
  expect(visibleLinks({ ...projects.frames, live: true })).toHaveLength(3);
});

test("Wappi links to both stores", () => {
  expect(visibleLinks(projects.wappi).map((l) => l.kind)).toEqual([
    "appStore",
    "googlePlay",
  ]);
});
