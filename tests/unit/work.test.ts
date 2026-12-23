import { expect, test } from "vitest";
import type { AppId } from "@/data/site";
import {
  appAt,
  copied,
  diskIn,
  lift,
  lightAlong,
  onPhone,
  progressFor,
  screenAt,
  stepFrom,
  storyStart,
  travel,
} from "@/lib/work";

const apps = ["frames", "wappi"] as const;
/** Every point of the section, in order. */
const all = Array.from({ length: 1001 }, (_, i) => i / 1000);
const during = (app: AppId) => all.filter((p) => appAt(p) === app);

test("Frames shows first, then Wappi", () => {
  expect(appAt(-1)).toBe("frames");
  expect(appAt(2)).toBe("wappi");
  expect(all.map(appAt).join()).toMatch(/^(frames,)+(wappi,?)+$/);
});

test("each app shows its screens one after the other, for equally long", () => {
  for (const app of apps) {
    const lengths = Array(4).fill(0);
    for (const p of during(app))
      if (p >= progressFor(app) - 0.02 && lift(p) === 1)
        lengths[screenAt(app, p, 4)]++;
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(4);
    expect(screenAt(app, 0, 4)).toBe(0);
    expect(screenAt(app, 1, 4)).toBe(3);
  }
});

test("the place to scroll to for an app shows that app on the phone", () => {
  for (const app of apps) {
    const progress = progressFor(app);
    expect(appAt(progress)).toBe(app);
    expect(onPhone(progress)).toBe(app);
    expect(travel(progress)).toBe(1);
    expect(lift(progress)).toBe(1);
    expect(screenAt(app, progress, 4)).toBe(0);
  }
});

test("the place to scroll to for a screen shows that screen", () => {
  for (const app of apps)
    for (const count of [3, 4])
      for (let screen = 0; screen < count; screen++) {
        const progress = progressFor(app, screen, count);
        expect(appAt(progress)).toBe(app);
        expect(screenAt(app, progress, count)).toBe(screen);
        expect(lift(progress)).toBe(1);
      }
});

test("one scroll goes from each screen to the next, and back", () => {
  for (const app of apps) {
    const place = (screen: number) => progressFor(app, screen, 4);
    for (const screen of [0, 1, 2]) {
      expect(stepFrom(place(screen), 1, 4)).toBe(place(screen + 1));
      expect(stepFrom(place(screen + 1), -1, 4)).toBe(place(screen));
    }
    // Then the phone goes back to sleep, and the page scrolls on as always.
    const before = stepFrom(place(0), -1, 4)!;
    expect(lift(before)).toBeCloseTo(0);
    expect(stepFrom(before, -1, 4)).toBeNull();
    expect(stepFrom(before, 1, 4)).toBe(place(0));
    const after = stepFrom(place(3), 1, 4)!;
    expect(stepFrom(after, 1, 4)).toBeNull();
    expect(after).toBeGreaterThan(place(3));
    expect(stepFrom(storyStart(app), 1, 4)).toBeNull();
  }
});

test("both apps have the same story, one step after the other", () => {
  for (const app of apps) {
    const story = during(app).filter(
      (p) => p >= storyStart(app) && p <= progressFor(app),
    );
    const first = (done: (p: number) => boolean) => story.findIndex(done);
    const steps = [
      first((p) => diskIn(app, 1, p) === 1),
      first((p) => copied(p) > 0),
      first((p) => copied(p) === 1),
      first((p) => lightAlong(p) !== null),
      first((p) => onPhone(p) === app && travel(p) > 0.3),
      first((p) => lift(p) > 0),
      first((p) => lift(p) === 1),
    ];
    expect(steps[0]).toBeGreaterThan(0);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(travel(storyStart(app))).toBe(0);
    expect(lift(storyStart(app))).toBe(0);
  }
});

test("the first disk is out before the second goes in", () => {
  for (const p of all)
    expect(
      Math.min(diskIn("frames", 1, p), diskIn("wappi", 1, p)),
    ).toBeLessThan(0.05);
  expect(diskIn("frames", 0, -1)).toBe(0);
  expect(diskIn("frames", 1, 0)).toBeCloseTo(0.7);
  expect(diskIn("wappi", 1, 0)).toBe(0);
});

test("the camera travels with the light", () => {
  for (const p of all) {
    const light = lightAlong(p);
    if (light !== null) expect(Math.abs(travel(p) - light)).toBeLessThan(0.15);
  }
});

test("nothing jumps while scrolling", () => {
  for (const at of [travel, lift, (p: number) => diskIn("frames", 1, p)])
    for (const p of all.slice(1))
      expect(Math.abs(at(p) - at(p - 0.001))).toBeLessThan(0.08);
});

test("the phone sleeps in its stand when its app changes, and at the ends", () => {
  expect(lift(0)).toBe(0);
  expect(lift(1)).toBe(0);
  const change = all.find((p) => onPhone(p) === "wappi")!;
  expect(lift(change)).toBe(0);
});
