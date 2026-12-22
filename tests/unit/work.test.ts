import { expect, test } from "vitest";
import {
  appAt,
  diskIn,
  lift,
  progressFor,
  shotScroll,
  travel,
} from "@/lib/work";

test("Frames shows first, then Wappi", () => {
  expect(appAt(-1)).toBe("frames");
  expect(appAt(0.55)).toBe("frames");
  expect(appAt(0.56)).toBe("wappi");
  expect(appAt(2)).toBe("wappi");
});

test("each app's screen rests, scrolls to its end, and rests again", () => {
  expect(shotScroll("frames", 0.27)).toBe(0);
  expect(shotScroll("frames", 0.39)).toBeCloseTo(0.5);
  expect(shotScroll("frames", 0.52)).toBe(1);
  expect(shotScroll("wappi", 0.6)).toBe(0);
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

test("the disk is in the drive before the camera leaves it", () => {
  expect(diskIn(0, -1)).toBe(0);
  expect(diskIn(1, 0)).toBeCloseTo(0.7);
  expect(diskIn(1, 0.05)).toBe(1);
  expect(travel(0.05)).toBe(0);
});

test("the phone starts and ends in its stand", () => {
  expect(lift(0)).toBe(0);
  expect(lift(1)).toBe(0);
});
