import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { AppId } from "@/data/site";
import { vertexShader } from "./computer";
import {
  adder,
  colors,
  dither,
  draw2d,
  light,
  makeCanvas,
  plastic,
  roundedShape,
  screenTexture,
  type Picture,
  type Tone,
} from "./core";

const W = 640;
const H = 960;
const STATUS_BAR = 58;

// An early phone's coarse pixels, and light sliding over the glass.
const fragmentShader = /* glsl */ `
  varying vec2 u;
  uniform sampler2D t;
  uniform float sheen;

  void main() {
    vec3 color = texture2D(t, u).rgb;
    vec2 p = u * vec2(320., 480.);
    vec2 f = fwidth(p);
    vec2 g = smoothstep(.42, .5, abs(fract(p) - .5));
    color *= 1. - .14 * max(g.x, g.y) * (1. - smoothstep(.3, .6, max(f.x, f.y)));
    float d = u.x * .7 + u.y - .95 - sheen;
    color += vec3(.9, .95, 1.) * .10 * smoothstep(.16, .0, abs(d));
    color += vec3(.9, .95, 1.) * .05 * smoothstep(.05, .0, abs(d - .3));
    gl_FragColor = vec4(color, 1.);
  }
`;

export type Phone = ReturnType<typeof makePhone>;

export function makePhone(
  screens: Partial<Record<AppId, Picture>>,
  titles: Record<AppId, string>,
) {
  const group = new THREE.Group();
  const add = adder(group);
  const shell = plastic(colors.shell, 0.55);
  const shade = plastic(colors.shade, 0.65);
  const dark = plastic("#17171a", 0.3);

  const slab = (
    [w, h, r]: [number, number, number],
    depth: number,
    bevel: number,
    material: THREE.Material,
    z: number,
  ) =>
    add(
      new THREE.ExtrudeGeometry(roundedShape(w, h, r), {
        depth,
        bevelEnabled: true,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 6,
        curveSegments: 18,
      }),
      material,
      0,
      0,
      z,
    );
  const box = (w: number, h: number, d: number, detail: number, r: number) =>
    new RoundedBoxGeometry(w, h, d, detail, r);
  const disc = (radius: number, depth: number) =>
    new THREE.CylinderGeometry(radius, radius, depth, 40).rotateX(Math.PI / 2);

  slab([2.42, 4.72, 0.36], 0.3, 0.1, shell, -0.2);
  slab([2.5, 4.8, 0.38], 0.05, 0.05, shade, -0.05);
  slab([2.2, 4.44, 0.24], 0.04, 0.02, dark, 0.17);

  // Back: battery cover, camera, and vents like the computer's
  add(new THREE.BoxGeometry(2.3, 0.025, 0.02), dark, 0, 0.9, -0.3);
  add(disc(0.22, 0.08), shade, -0.72, 1.75, -0.31);
  add(disc(0.13, 0.1), dark, -0.72, 1.75, -0.32);
  for (let i = 0; i < 6; i++)
    add(
      new THREE.BoxGeometry(0.04, 0.3, 0.02),
      dark,
      0.45 + i * 0.09,
      -1.85,
      -0.305,
    );

  // Front: earpiece, light and real buttons
  add(box(0.52, 0.05, 0.03, 2, 0.015), shade, 0, 2.06, 0.235);
  add(box(0.09, 0.05, 0.03, 2, 0.015), light(), 0.72, 2.06, 0.235);
  add(
    box(0.56, 0.4, 0.12, 4, 0.05),
    plastic(colors.orange, 0.45),
    0,
    -1.86,
    0.25,
  );
  add(box(0.2, 0.2, 0.02, 2, 0.01), plastic("#fff1d8", 0.5), 0, -1.86, 0.31);
  for (const [x, mark] of [
    [-0.7, "#2f8f4e"],
    [0.7, "#c93a2b"],
  ] as const) {
    add(box(0.54, 0.24, 0.12, 4, 0.05), shell, x, -1.86, 0.25);
    add(
      new THREE.BoxGeometry(0.2, 0.05, 0.02),
      plastic(mark, 0.5),
      x,
      -1.86,
      0.312,
    );
  }
  add(box(0.08, 0.7, 0.16, 3, 0.03), shade, -1.33, 1.05, -0.03);
  add(box(0.08, 0.3, 0.16, 3, 0.03), shade, 1.33, 1.3, -0.03);

  // Screen
  const canvas = makeCanvas(W, H);
  const x = draw2d(canvas);
  const map = screenTexture(canvas);
  const uniforms = { t: { value: map }, sheen: { value: 0 } };
  add(
    new THREE.PlaneGeometry(2.04, 3.06),
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader }),
    0,
    0.29,
    0.236,
  );
  const glow = new THREE.PointLight("#e6eeff", 3, 5, 1.8);
  glow.position.set(0, 0.3, 1.8);
  group.add(glow);

  const inBlackAndWhite: Partial<Record<AppId, Picture>> = {};
  let shown = "";

  /** Shows an app, scrolled from 0 (top) to 1 (bottom). */
  function draw(app: AppId, scroll: number, tone: Tone) {
    const full = screens[app];
    if (!full) return;
    if (!tone) inBlackAndWhite[app] ??= dither(full, 1.15, 0.03);
    const picture = tone ? full : inBlackAndWhite[app]!;
    const top = Math.round(scroll * (picture.height - (H - STATUS_BAR)));
    const now = new Date();
    const two = (n: number) => String(n).padStart(2, "0");
    const clock = `${two(now.getHours())}:${two(now.getMinutes())}`;
    const key = [app, top, tone, clock].join();
    if (key === shown) return;
    shown = key;

    const room = H - STATUS_BAR;
    x.drawImage(picture, 0, top, W, room, 0, STATUS_BAR, W, room);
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

/** Fits a screenshot to the phone's screen width. */
export function phonePicture(image: HTMLImageElement) {
  const canvas = makeCanvas(W, Math.round((image.height * W) / image.width));
  draw2d(canvas).drawImage(image, 0, 0, W, canvas.height);
  return canvas;
}
