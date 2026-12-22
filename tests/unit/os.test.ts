import { beforeEach, expect, test, vi } from "vitest";
import { createOS, type Art, type ScreenText } from "@/scene/os";

// A canvas that draws nothing. Letters are 14 px wide, as on the real screen.
function fakeCanvas() {
  const context = new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) => {
      if (key === "measureText")
        return (s: string) => ({ width: s.length * 14 });
      return target[key] ?? (() => undefined);
    },
  });
  return { width: 0, height: 0, getContext: () => context };
}

const text: ScreenText = {
  titles: { me: "Moi", frames: "Frames", wappi: "Wappi", resume: "CV" },
  me: ["a", "b", "c"],
  frames: ["a", "b"],
  wappi: ["a", "b"],
  soon: "Bientôt",
  stores: "App Store",
  copying: ["Copie de Frames", "vers le téléphone"],
  resume: [{ name: "Workcube", dates: "2022–", role: "Dev" }],
};

let opened: string[];
let typed: string;
const start = (reduced = true) => {
  const os = createOS({
    desk: { fill: "#000", dot: "#000" },
    art: {} as Art,
    text,
    reduced,
    onOpen: (id) => opened.push(id),
    onType: (letter) => (typed += letter),
  });
  os.first();
  opened = [];
  return os;
};
/** Presses and lets go at a point on the screen. */
const click = (os: ReturnType<typeof createOS>, x: number, y: number) => {
  os.down(x, y);
  os.up();
};

beforeEach(() => {
  opened = [];
  typed = "";
  vi.stubGlobal("document", { createElement: fakeCanvas });
});

test("clicking an icon opens its window", () => {
  const os = start();
  click(os, 583, 290);
  expect(opened).toEqual(["wappi"]);
  expect(os.windows().map((w) => w.id)).toEqual(["me", "wappi"]);
});

test("the cross in a window's corner closes it, and nothing else does", () => {
  const os = start();
  const [me] = os.windows();
  click(os, me.x + 16, me.y + 16);
  click(os, me.x + me.w - 60, me.y + 16);
  expect(os.windows()).toHaveLength(1);
  click(os, me.x + me.w - 16, me.y + 16);
  expect(os.windows()).toEqual([]);
});

test("the pointer shows that a window can be moved by its title bar", () => {
  const os = start();
  const [me] = os.windows();
  os.move(me.x + 200, me.y + 100);
  expect(os.pointer).toBe("arrow");
  os.move(me.x + 200, me.y + 10);
  expect(os.pointer).toBe("move");
  os.move(me.x + me.w - 16, me.y + 16);
  expect(os.pointer).toBe("arrow");
  os.down(me.x + 200, me.y + 10);
  os.move(me.x + 210, me.y + 300);
  expect(os.pointer).toBe("move");
});

test("a window moves by its title bar and can't be lost off the screen", () => {
  const os = start();
  const [me] = os.windows();
  os.down(me.x + 200, me.y + 10);
  os.move(me.x + 230, me.y + 50);
  expect(os.windows()[0]).toMatchObject({ x: me.x + 30, y: me.y + 40 });
  os.move(5000, 5000);
  expect(os.windows()[0].x).toBeLessThanOrEqual(560);
  expect(os.windows()[0].y).toBeLessThanOrEqual(440);
  os.move(-5000, -5000);
  expect(os.windows()[0].x).toBeGreaterThanOrEqual(-300);
  expect(os.windows()[0].y).toBeGreaterThanOrEqual(34);
});

test("the demo shows every window once, then stops", () => {
  const os = start(false);
  for (let i = 0; i < 400; i++) os.draw(0.25);
  expect(opened).toEqual(["frames", "wappi", "resume", "me"]);
});

test("there is no demo with reduced motion", () => {
  const os = start(true);
  for (let i = 0; i < 400; i++) os.draw(0.25);
  expect(opened).toEqual([]);
});

test("the computer starts up, then types the name", () => {
  const os = start(false);
  expect(os.windows()).toEqual([]);
  for (let i = 0; i < 40; i++) os.draw(0.1);
  expect(os.windows().map((w) => w.id)).toEqual(["me"]);
  expect(typed).toBe("Yunus Cem Özay");
});

test("a window opened while the computer starts up doesn't wait for it", () => {
  const os = start(false);
  os.draw(0.1);
  os.open("frames");
  for (let i = 0; i < 5; i++) os.draw(0.1);
  expect(os.windows().map((w) => w.id)).toEqual(["me", "frames"]);
});

test("with reduced motion the name is there at once", () => {
  const os = start(true);
  os.draw(0.1);
  expect(os.windows().map((w) => w.id)).toEqual(["me"]);
  expect(typed).toBe("");
});

test("copying ends the start-up and is redrawn only when its bar grows", () => {
  const os = start(false);
  os.copy(0);
  expect(os.windows().map((w) => w.id)).toEqual(["me"]);
  expect(os.draw(0)).toBe(true);
  expect(os.draw(0)).toBe(false);
  os.copy(0.001);
  expect(os.draw(0)).toBe(false);
  os.copy(0.5);
  expect(os.draw(0)).toBe(true);
  os.copy(null);
  expect(os.draw(0)).toBe(true);
});

test("the demo waits while an app is being copied", () => {
  const os = start(false);
  os.copy(0.5);
  for (let i = 0; i < 400; i++) os.draw(0.25);
  expect(opened).toEqual([]);
  os.copy(null);
  for (let i = 0; i < 400; i++) os.draw(0.25);
  expect(opened).toEqual(["frames", "wappi", "resume", "me"]);
});
