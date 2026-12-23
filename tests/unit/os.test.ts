import { beforeEach, expect, test, vi } from "vitest";
import { createOS, type ScreenText } from "@/scene/os";

/** The words on the screen since it was last drawn. */
let words: string[];

// A canvas that only remembers words. Letters are 14 px wide, as on the real
// screen.
function fakeCanvas() {
  const context = new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) => {
      if (key === "measureText")
        return (s: string) => ({ width: s.length * 14 });
      if (key === "fillText") return (s: string) => words.push(s);
      return target[key] ?? (() => undefined);
    },
  });
  return { width: 0, height: 0, getContext: () => context };
}

const text: ScreenText = {
  titles: { frames: "Frames", wappi: "Wappi" },
  about: "À propos",
  me: ["a", "b", "c"],
  copying: (app) => [`Copie de ${app}`, "vers le téléphone"],
};

let gone: string[];
let typed: string;
const start = (reduced = true) => {
  const os = createOS({
    desk: { fill: "#000", dot: "#000" },
    portrait: {} as CanvasImageSource,
    text,
    reduced,
    onGo: (place) => gone.push(place),
    onType: (letter) => (typed += letter),
  });
  os.first();
  return os;
};
const run = (os: ReturnType<typeof createOS>, seconds: number) => {
  for (let i = 0; i < seconds * 10; i++) {
    const before = words;
    words = [];
    if (!os.draw(0.1)) words = before;
  }
};

beforeEach(() => {
  gone = [];
  typed = "";
  words = [];
  vi.stubGlobal("document", { createElement: fakeCanvas });
});

test("a link on the screen takes the visitor to its part of the page", () => {
  const os = start();
  os.draw(0);
  for (const x of [120, 320, 510]) os.press(x, 418);
  expect(gone).toEqual(["frames", "wappi", "about"]);
});

test("nothing else on the screen can be pressed", () => {
  const os = start();
  os.draw(0);
  for (const [x, y] of [
    [120, 200],
    [500, 100],
    [320, 20],
    [320, 475],
  ])
    os.press(x, y);
  expect(gone).toEqual([]);
});

test("a link lights up only while it is pointed at", () => {
  const os = start();
  os.draw(0);
  expect(os.draw(0)).toBe(false);
  os.move(120, 418);
  expect(os.draw(0)).toBe(true);
  os.leave();
  expect(os.draw(0)).toBe(true);
  expect(os.draw(0)).toBe(false);
});

test("the computer starts up, then types all its text", () => {
  const os = start(false);
  run(os, 0.5);
  expect(words).toEqual(["YCÖ"]);
  run(os, 3.5);
  expect(words).toContain("Yunus Cem");
  expect(words).toContain("Özay");
  expect(words).toContain("c");
  expect(typed).toBe("Yunus CemÖzayabc");
});

test("the text comes letter by letter, but the links are there at once", () => {
  const os = start(false);
  run(os, 1.9);
  expect(words).toContain("Frames");
  expect(words).not.toContain("Yunus Cem");
  expect(words).not.toContain("a");
});

test("links that can't be seen yet can't be pressed", () => {
  const os = start(false);
  os.draw(0.1);
  os.press(120, 418);
  expect(gone).toEqual([]);
});

test("with reduced motion the name is there at once", () => {
  const os = start(true);
  os.draw(0);
  expect(words).toContain("Yunus Cem");
  expect(typed).toBe("");
});

test("copying ends the start-up and is redrawn only when its bar grows", () => {
  const os = start(false);
  os.copy("frames", 0);
  expect(os.draw(0)).toBe(true);
  expect(words).toContain("Copie de frames");
  expect(os.draw(0)).toBe(false);
  os.copy("frames", 0.001);
  expect(os.draw(0)).toBe(false);
  os.copy("frames", 0.5);
  expect(os.draw(0)).toBe(true);
  os.copy("wappi", 0.5);
  expect(os.draw(0)).toBe(true);
  expect(words).toContain("Copie de wappi");
  os.copy("wappi", null);
  expect(os.draw(0)).toBe(true);
});
