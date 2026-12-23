import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// The site must not hand out an email address, nor keep the old mail form.
const FORBIDDEN = ["mailto:", "gmail.com", "emailjs"];
const FOLDERS = [".next/static", ".next/server/app"];

function* files(folder: string): Generator<string> {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else if (/\.(html|js|json|rsc|txt|css|body|meta)$/.test(entry.name))
      yield path;
  }
}

test.runIf(existsSync(".next/BUILD_ID"))(
  "the built site has no email address and no mail form",
  () => {
    const found: string[] = [];
    for (const folder of FOLDERS)
      for (const file of files(folder)) {
        const text = readFileSync(file, "utf8").toLowerCase();
        for (const word of FORBIDDEN)
          if (text.includes(word)) found.push(`${file}: ${word}`);
      }
    expect(found).toEqual([]);
  },
);

test("the check above has a build to look at", () => {
  expect(
    existsSync(".next/BUILD_ID"),
    "run `npm run build` first, so the built site can be checked",
  ).toBe(true);
});
