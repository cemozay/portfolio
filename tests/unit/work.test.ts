import { expect, test } from "vitest";
import {
  appAt,
  copied,
  diskIn,
  lift,
  progressFor,
  shotScroll,
  lightAlong,
  travel,
} from "@/lib/work";

test("Frames shows first, then Wappi", () => {
  expect(appAt(-1)).toBe("frames");
  expect(appAt(0.62)).toBe("frames");
  expect(appAt(0.63)).toBe("wappi");
  expect(appAt(2)).toBe("wappi");
});

test("each app's screen rests, scrolls to its end, and rests again", () => {
  expect(shotScroll("frames", 0.39)).toBe(0);
  expect(shotScroll("frames", 0.485)).toBeCloseTo(0.5);
  expect(shotScroll("frames", 0.58)).toBeCloseTo(1);
  expect(shotScroll("wappi", 0.66)).toBe(0);
  expect(shotScroll("wappi", 0.9)).toBe(1);
});

test("the place to scroll to for an app shows that app on the phone", () => {
  for (const app of ["frames", "wappi"] as const) {
    const progress = progressFor(app);
    expect(appAt(progress)).toBe(app);
    expect(travel(progress)).toBe(1);
    expect(lift(progress)).toBe(1);
  }
});

test("the disk goes in, then the app is copied, then the camera leaves", () => {
  expect(diskIn(0, -1)).toBe(0);
  expect(diskIn(1, 0)).toBeCloseTo(0.7);
  expect(diskIn(1, 0.04)).toBe(1);
  expect(copied(0.04)).toBe(0);
  expect(copied(0.1)).toBeCloseTo(0.5);
  expect(copied(0.16)).toBe(1);
  expect(travel(0.16)).toBe(0);
});

test("a light brings each app to the phone just before it shows", () => {
  expect(lightAlong(0.16)).toBeNull();
  expect(lightAlong(0.23)).toBeCloseTo(0.5, 1);
  expect(lightAlong(0.31)).toBeNull();
  expect(lift(0.3)).toBe(0);
  expect(lightAlong(0.45)).toBeNull();
  expect(lightAlong(0.625)).toBeGreaterThan(0.9);
  expect(lightAlong(0.631)).toBeNull();
});

test("the camera travels with the light", () => {
  for (const progress of [0.2, 0.23, 0.27])
    expect(Math.abs(travel(progress) - lightAlong(progress)!)).toBeLessThan(
      0.15,
    );
});

test("the phone starts and ends in its stand", () => {
  expect(lift(0)).toBe(0);
  expect(lift(1)).toBe(0);
});
