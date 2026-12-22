import * as THREE from "three";
import type { AppId } from "@/data/site";
import { vertexShader } from "./computer";
import {
  box,
  colors,
  draw2d,
  light,
  makeCanvas,
  parts,
  plastic,
  roundedShape,
  screenTexture,
  slab,
  type Picture,
} from "./core";

const W = 640;
const H = 1000;
const STATUS_BAR = 58;
/** The room for the app itself. */
const ROOM = H - STATUS_BAR;
export const SHOT = { width: W, height: ROOM };

// An early phone's coarse pixels, and light sliding over the glass.
const fragmentShader = /* glsl */ `
  varying vec2 u;
  uniform sampler2D t;
  uniform float sheen;
  uniform float on;

  void main() {
    vec3 color = texture2D(t, u).rgb;
    vec2 p = u * vec2(320., 500.);
    vec2 f = fwidth(p);
    vec2 g = smoothstep(.42, .5, abs(fract(p) - .5));
    color *= 1. - .14 * max(g.x, g.y) * (1. - smoothstep(.3, .6, max(f.x, f.y)));
    float d = u.x * .7 + u.y - .95 - sheen;
    float shine = .10 * smoothstep(.16, .0, abs(d));
    shine += .05 * smoothstep(.05, .0, abs(d - .3));
    // Glass lightens what is dark, but hardly shows on a white screen.
    color += vec3(.9, .95, 1.) * shine * (1. - color);
    // Asleep in its stand, the screen is dark but not quite black.
    gl_FragColor = vec4(mix(vec3(.045, .04, .04), color, on), 1.);
  }
`;

export type Phone = ReturnType<typeof makePhone>;

/** The phone, 3 units high around its own middle. */
export function makePhone(
  screens: Partial<Record<AppId, Picture[]>>,
  titles: Record<AppId, string>,
) {
  const group = new THREE.Group();
  const { add, join } = parts(group);
  const shell = plastic(colors.shell, 0.55);
  const shade = plastic(colors.shade, 0.65);
  const metal = plastic("#cfc6b4", 0.28, { metalness: 0.95 });
  const dark = plastic("#120e0c", 0.42, { envMapIntensity: 0.25 });

  add(slab(roundedShape(1.5, 2.94, 0.24), 0.14, 0.06), shell, 0, 0, -0.12);
  add(slab(roundedShape(1.61, 3.05, 0.29), 0.035, 0.012), metal, 0, 0, -0.04);
  add(slab(roundedShape(1.45, 2.89, 0.21), 0.012, 0.014), dark, 0, 0, 0.076);

  // Back: battery cover, camera, and vents like the computer's
  const back = -0.182;
  add(box(1.44, 0.016, 0.01, 0.004, 1), dark, 0, 0.62, back);
  const disc = (radius: number, depth: number) =>
    new THREE.CylinderGeometry(radius, radius, depth, 32).rotateX(Math.PI / 2);
  add(disc(0.17, 0.05), metal, -0.42, 1.1, back - 0.01);
  add(disc(0.12, 0.06), dark, -0.42, 1.1, back - 0.012);
  for (let i = 0; i < 6; i++)
    add(box(0.025, 0.2, 0.01, 0.004, 1), dark, 0.25 + i * 0.06, -1.15, back);

  // Front: earpiece, light, and one hollow button
  for (let i = 0; i < 9; i++)
    add(disc(0.013, 0.012), metal, (i - 4) * 0.042, 1.32, 0.104);
  add(box(0.05, 0.03, 0.012, 0.005, 1), light(), 0.52, 1.32, 0.104);
  add(new THREE.TorusGeometry(0.165, 0.016, 10, 40), metal, 0, -1.2, 0.104);
  const hollow = new THREE.SphereGeometry(0.42, 28, 8, 0, 7, 0, 0.385);
  add(hollow.rotateX(-Math.PI / 2), dark, 0, -1.2, 0.49);
  for (const [w, h, x, y] of [
    [0.11, 0.014, 0, 0.048],
    [0.11, 0.014, 0, -0.048],
    [0.014, 0.11, 0.048, 0],
    [0.014, 0.11, -0.048, 0],
  ])
    add(box(w, h, 0.01, 0.004, 1), shell, x, -1.2 + y, 0.1);

  // Sides: volume and power
  add(box(0.05, 0.22, 0.08, 0.018), metal, -0.815, 0.86, -0.03);
  add(box(0.05, 0.22, 0.08, 0.018), metal, -0.815, 0.58, -0.03);
  add(box(0.05, 0.3, 0.08, 0.018), shade, 0.815, 0.8, -0.03);
  join();

  // Screen
  const canvas = makeCanvas(W, H);
  const x = draw2d(canvas);
  const map = screenTexture(canvas);
  const uniforms = {
    t: { value: map },
    sheen: { value: 0 },
    on: { value: 1 },
  };
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.33, (1.33 * H) / W),
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader }),
  );
  screen.position.set(0, 0.16, 0.104);
  group.add(screen);

  let shown = "";

  /** Shows an app's screen number `at`, or two while one swipes to the next. */
  function draw(app: AppId, at: number) {
    const pictures = screens[app];
    if (!pictures) return;
    const left = Math.round((at % 1) * W);
    const now = new Date();
    const two = (n: number) => String(n).padStart(2, "0");
    const clock = `${two(now.getHours())}:${two(now.getMinutes())}`;
    const first = Math.floor(at);
    const key = [app, first, left, clock].join();
    if (key === shown) return;
    shown = key;

    x.drawImage(pictures[first], -left, STATUS_BAR);
    if (left) x.drawImage(pictures[first + 1], W - left, STATUS_BAR);
    x.fillStyle = "#fbfaf6";
    x.fillRect(0, 0, W, STATUS_BAR);
    x.fillStyle = "#14151a";
    x.fillRect(0, STATUS_BAR - 4, W, 4);
    x.font = '33px "Departure Mono"';
    x.textBaseline = "middle";
    x.textAlign = "left";
    x.fillText(titles[app], 20, 28);
    x.textAlign = "right";
    x.fillText(clock, W - 20, 28);
    map.needsUpdate = true;
  }

  return { group, uniforms, draw };
}

/** Fits a whole screenshot on the phone's screen, in its own top colour. */
export function phonePicture(image: HTMLImageElement) {
  const canvas = makeCanvas(W, ROOM);
  const x = draw2d(canvas);
  x.drawImage(image, 0, 0, 1, 1, 0, 0, W, ROOM);
  const size = Math.min(W / image.width, ROOM / image.height);
  const [w, h] = [image.width * size, image.height * size];
  x.drawImage(image, (W - w) / 2, (ROOM - h) / 2, w, h);
  return canvas;
}

/** The phone's charging stand, at height 0. */
export function makeStand() {
  const group = new THREE.Group();
  const { add, join } = parts(group);
  const shell = plastic(colors.shell, 0.6);
  const dark = plastic(colors.dark, 0.6);
  add(box(1.5, 0.28, 1.2, 0.1, 5), shell, 0, 0.14, 0);
  add(box(1.24, 0.05, 0.3, 0.02), dark, 0, 0.265, 0.12);
  add(box(1.1, 0.8, 0.14, 0.05).rotateX(-0.26), shell, 0, 0.58, -0.28);
  add(box(0.08, 0.05, 0.03, 0.01, 1), light(), 0.52, 0.15, 0.598);
  join();
  return group;
}
