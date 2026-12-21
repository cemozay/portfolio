import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { adder, colors, light, plastic, screenTexture } from "./core";

// The tube's curve, scan lines, glow and glass. `on` runs from 0 to 1 as the
// screen switches on: a bright line that opens into a picture.
const fragmentShader = /* glsl */ `
  varying vec2 u;
  uniform sampler2D t;
  uniform float time;
  uniform float on;

  void main() {
    vec2 c = u - .5;
    float openX = smoothstep(0., .35, on);
    float openY = mix(.006, 1., smoothstep(.3, 1., on));
    float open = step(abs(c.x), .5 * openX) * step(abs(c.y), .5 * openY);
    c.y /= openY;
    vec2 q = c * (1.02 + .07 * dot(c, c)) + .5;

    vec3 color = vec3(
      texture2D(t, q + vec2(.0007, 0.)).r,
      texture2D(t, q).g,
      texture2D(t, q - vec2(.0007, 0.)).b
    );
    vec3 halo = (texture2D(t, q, 4.).rgb + texture2D(t, q, 5.).rgb) * .5;

    // Scan lines fade out when they would be too fine to draw cleanly.
    float n = q.y * 240.;
    float amount = .13 * (1. - smoothstep(.25, .55, fwidth(n)));
    color = color * (1. - amount + amount * sin(n * 6.2831)) + halo * .09;

    float band = fract(q.y + time * .1);
    color *= 1. + .035 * smoothstep(0., .1, band) * (1. - smoothstep(.1, .2, band));
    vec2 edge = smoothstep(vec2(.5), vec2(.488), abs(q - .5));
    color *= edge.x * edge.y * (1. - .62 * dot(c, c));
    float shine = length((u - vec2(.16, .9)) * vec2(1., 1.3));
    color += vec3(.9, .95, 1.) * .07 * (1. - smoothstep(0., .42, shine));
    color = mix(vec3(1.), color, smoothstep(.45, 1., on)) * open;
    gl_FragColor = vec4(color, 1.);
  }
`;

export const vertexShader = /* glsl */ `
  varying vec2 u;

  void main() {
    u = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const box = (w: number, h: number, d: number, detail: number, r: number) =>
  new RoundedBoxGeometry(w, h, d, detail, r);

export type Computer = ReturnType<typeof makeComputer>;

export function makeComputer(picture: HTMLCanvasElement) {
  const group = new THREE.Group();
  const add = adder(group);
  const shell = plastic(colors.shell, 0.6);
  const shade = plastic(colors.shade, 0.7);
  const dark = plastic("#1b1a1a", 0.5);

  // Monitor
  add(box(3.6, 3.1, 1, 5, 0.14), shell, 0, 0.38, 0.5);
  add(box(3, 2.5, 1.7, 5, 0.22), shade, 0, 0.35, -0.75);
  add(box(3.08, 2.36, 0.2, 5, 0.09), shade, 0, 0.62, 0.95);
  add(box(2.92, 2.2, 0.2, 5, 0.09), dark, 0, 0.62, 0.985);
  for (let i = 0; i < 9; i++)
    add(
      new THREE.BoxGeometry(0.05, 0.18, 0.05),
      dark,
      -1.45 + i * 0.1,
      -0.88,
      0.99,
    );
  add(box(1.15, 0.12, 0.05, 3, 0.02), dark, 0.75, -0.88, 0.99);
  add(box(0.18, 0.09, 0.05, 3, 0.02), light(), 1.52, -0.88, 1);

  // Case with its disk drive
  add(box(3.9, 0.55, 3, 5, 0.1), shell, 0, -1.5, 0);
  add(box(2.4, 0.16, 2, 4, 0.05), dark, 0, -1.17, 0);
  add(new THREE.BoxGeometry(1.3, 0.05, 0.05), dark, 0.9, -1.46, 1.49);
  add(new THREE.BoxGeometry(0.36, 0.12, 0.06), shade, 0.9, -1.46, 1.49);

  // Keyboard
  const keyboard = new THREE.Group();
  const addKey = adder(keyboard);
  addKey(box(3.7, 0.2, 1.35, 4, 0.07), shell, 0, 0, 0);
  const places: { at: [number, number, number]; edge: boolean }[] = [];
  [15, 15, 14, 13].forEach((count, row) => {
    for (let i = 0; i < count; i++)
      places.push({
        at: [-((count - 1) * 0.23) / 2 + i * 0.23, 0.15, -0.44 + row * 0.23],
        edge: i === 0 || i === count - 1,
      });
  });
  const keys = new THREE.InstancedMesh(
    box(0.2, 0.13, 0.2, 2, 0.035),
    plastic("#ffffff", 0.55),
    places.length,
  );
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  places.forEach(({ edge }, i) => {
    const plain = edge ? "#a39579" : "#ebe2cd";
    keys.setColorAt(i, color.set(i === 0 ? colors.orange : plain));
  });
  keyboard.add(keys);
  addKey(
    box(1.5, 0.13, 0.2, 2, 0.035),
    plastic("#ebe2cd", 0.55),
    0,
    0.15,
    0.48,
  );
  keyboard.position.set(0, -1.62, 2.55);
  keyboard.rotation.x = 0.1;
  group.add(keyboard);

  // Picture tube
  const map = screenTexture(picture);
  const glass = new THREE.PlaneGeometry(2.76, 2.07, 28, 21);
  const points = glass.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const a = points.getX(i) / 1.38;
    const b = points.getY(i) / 1.035;
    points.setZ(i, 0.1 * (1 - (a * a + b * b) / 2));
  }
  const uniforms = {
    t: { value: map },
    time: { value: 0 },
    on: { value: 1 },
  };
  const screen = add(
    glass,
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader }),
    0,
    0.62,
    1.092,
  );
  const glow = new THREE.PointLight("#e6eeff", 9, 8, 1.8);
  glow.position.set(0, 0.2, 2.9);
  group.add(glow);

  /** Holds one key down, or none with null. */
  function press(key: number | null) {
    places.forEach(({ at: [x, y, z] }, i) => {
      const down = key !== null && i === key % places.length;
      keys.setMatrixAt(i, matrix.makeTranslation(x, down ? y - 0.045 : y, z));
    });
    keys.instanceMatrix.needsUpdate = true;
  }
  press(null);

  return { group, screen, map, uniforms, press };
}
