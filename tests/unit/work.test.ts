import { expect, test } from "vitest";
import {
  appAt,
  copied,
  diskIn,
  lift,
  progressFor,
  screenAt,
  lightAlong,
  travel,
} from "@/lib/work";

test("Frames shows first, then Wappi", () => {
  expect(appAt(-1)).toBe("frames");
  expect(appAt(0.63)).toBe("frames");
  expect(appAt(0.64)).toBe("wappi");
  expect(appAt(2)).toBe("wappi");
});

test("each app shows its screens one after the other, for equally long", () => {
  const shown = (app: "frames" | "wappi", from: number, count: number) => {
    const lengths = Array(count).fill(0);
    for (let p = from; appAt(p) === app && p < 0.93; p += 0.001)
      lengths[screenAt(app, p, count)]++;
    return lengths;
  };
  for (const lengths of [shown("frames", 0.341, 4), shown("wappi", 0.64, 2)])
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(4);
  expect(screenAt("frames", 0, 4)).toBe(0);
  expect(screenAt("frames", 1, 4)).toBe(3);
  expect(screenAt("wappi", 1, 2)).toBe(1);
});

test("the place to scroll to for an app shows that app on the phone", () => {
  for (const app of ["frames", "wappi"] as const) {
    const progress = progressFor(app);
    expect(appAt(progress)).toBe(app);
    expect(travel(progress)).toBe(1);
    expect(lift(progress)).toBe(1);
    expect(screenAt(app, progress, 4)).toBe(0);
  }
});

test("the disk goes in, then the app is copied, then the camera leaves", () => {
  expect(diskIn(0, -1)).toBe(0);
  expect(diskIn(1, 0)).toBeCloseTo(0.7);
  expect(diskIn(1, 0.035)).toBe(1);
  expect(copied(0.035)).toBe(0);
  expect(copied(0.09)).toBeCloseTo(0.5);
  expect(copied(0.146)).toBe(1);
  expect(travel(0.145)).toBe(0);
});

test("a light brings each app to the phone just before it shows", () => {
  expect(lightAlong(0.145)).toBeNull();
  expect(lightAlong(0.21)).toBeCloseTo(0.5, 1);
  expect(lightAlong(0.276)).toBeNull();
  expect(lift(0.27)).toBe(0);
  expect(lightAlong(0.45)).toBeNull();
  expect(lightAlong(0.635)).toBeGreaterThan(0.9);
  expect(lightAlong(0.641)).toBeNull();
});

test("the camera travels with the light", () => {
  for (const progress of [0.18, 0.21, 0.25])
    expect(Math.abs(travel(progress) - lightAlong(progress)!)).toBeLessThan(
      0.15,
    );
});

test("the phone starts and ends in its stand", () => {
  expect(lift(0)).toBe(0);
  expect(lift(1)).toBe(0);
});
