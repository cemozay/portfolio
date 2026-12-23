import { expect, test } from "vitest";
import { lean, viewOf } from "@/scene/views";

test("the camera leans with the pointer without drifting away", () => {
  const view = viewOf("phone", { x: 0, y: 0, unit: 100 });
  const before = view.away.toArray();
  const once = lean(view, 1, 1).away.toArray();
  expect(once).not.toEqual(before);
  for (let i = 0; i < 100; i++) lean(view, 1, 1);
  expect(view.away.toArray()).toEqual(before);
  expect(lean(view, 1, 1).away.toArray()).toEqual(once);
});
