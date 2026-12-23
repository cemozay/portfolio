import { expect, test } from "vitest";
import { steps } from "@/lib/steps";

test("steps jumps from one level to the next", () => {
  const ease = steps(4);
  expect(ease(0)).toBe(0);
  expect(ease(0.26)).toBe(0.5);
  expect(ease(1)).toBe(1);
});
