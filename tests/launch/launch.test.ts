// The go-live check: `npm run check:launch`. It fails while anything on the
// site is still a stand-in for the real thing. Not part of `npm test`.
import { expect, test } from "vitest";
import { appIds, projects } from "@/data/site";

for (const id of appIds)
  test(`${id} has nothing left standing in for the real thing`, () => {
    expect(projects[id].standIns).toEqual([]);
  });

test.skipIf(process.env.ALLOW_SOON === "1")(
  "Frames is out (set ALLOW_SOON=1 to go live with 'Launching soon')",
  () => {
    expect(projects.frames.live).toBe(true);
  },
);

for (const id of appIds)
  test(`${id}'s page has screenshots`, () => {
    expect(projects[id].shots.length).toBeGreaterThan(0);
  });
