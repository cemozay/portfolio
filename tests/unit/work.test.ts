import { expect, test } from "vitest";
import { appAt, progressFor, shotScroll } from "@/lib/work";

test("Frames shows in the first half, Wappi in the second", () => {
  expect(appAt(-1)).toBe("frames");
  expect(appAt(0.49)).toBe("frames");
  expect(appAt(0.5)).toBe("wappi");
  expect(appAt(2)).toBe("wappi");
});

test("each app's screen rests, scrolls to its end, and rests again", () => {
  expect(shotScroll("frames", 0)).toBe(0);
  expect(shotScroll("frames", 0.3)).toBeCloseTo(0.49);
  expect(shotScroll("frames", 0.5)).toBe(1);
  expect(shotScroll("wappi", 0.55)).toBe(0);
  expect(shotScroll("wappi", 1)).toBe(1);
});

test("the place to scroll to for an app shows that app", () => {
  expect(appAt(progressFor("frames"))).toBe("frames");
  expect(appAt(progressFor("wappi"))).toBe("wappi");
});
