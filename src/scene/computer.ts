import * as THREE from "three";
import {
  box,
  colors,
  funnel,
  light,
  parts,
  plastic,
  roundedShape,
  screenTexture,
  slab,
} from "./core";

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

/** The middle of the disk drive's slot, on the computer. */
export const SLOT = new THREE.Vector3(0.95, 0.6, 1.53);

export type Computer = ReturnType<typeof makeComputer>;

/** A monitor on a flat case, standing at height 0. */
export function makeComputer(
  picture: HTMLCanvasElement,
  logo: HTMLImageElement,
) {
  const group = new THREE.Group();
  const shell = plastic(colors.shell, 0.6);
  const shade = plastic(colors.shade, 0.68, { side: THREE.DoubleSide });
  const dark = plastic(colors.dark, 0.5, { side: THREE.DoubleSide });
  const { add, join } = parts(group);

  // Case: feet, a seam around the middle, vents, and the drive
  for (const x of [-1.6, 1.6])
    for (const z of [-1.1, 1.1])
      add(box(0.4, 0.1, 0.4, 0.03), dark, x, 0.05, z);
  add(box(3.9, 0.7, 3, 0.1, 4), shell, 0, 0.43, 0);
  add(box(3.915, 0.022, 3.015, 0.008, 1), dark, 0, 0.26, 0);
  add(box(1.42, 0.3, 0.05, 0.02), shade, SLOT.x, SLOT.y, 1.49);
  add(box(1.2, 0.06, 0.06, 0.02), dark, SLOT.x, SLOT.y, 1.495);
  add(box(0.34, 0.14, 0.055, 0.03), dark, SLOT.x, SLOT.y, 1.493);
  add(box(0.13, 0.05, 0.05, 0.015), light(), 1.52, 0.36, 1.485);
  for (let i = 0; i < 9; i++)
    for (const side of [-1, 1])
      add(
        box(0.03, 0.28, 0.07, 0.01, 1),
        dark,
        side * 1.945,
        0.5,
        -1.1 + i * 0.16,
      );

  // Neck, then the monitor: a front frame around the tube, and its back
  add(box(2.5, 0.2, 2, 0.05), dark, 0, 0.84, -0.05);
  const frame = roundedShape(3.5, 3, 0.16);
  const opening = roundedShape(2.94, 2.26, 0.16).getPoints(12).reverse();
  frame.holes.push(
    new THREE.Path(opening.map(({ x, y }) => new THREE.Vector2(x, y + 0.2))),
  );
  const middle = 2.47;
  add(slab(frame, 0.5, 0.06), shell, 0, middle, 0.44);
  add(box(3.5, 3, 0.08, 0.03, 2), dark, 0, middle, 0.36);
  add(box(3.56, 3.06, 0.7, 0.16, 4), shell, 0, middle, 0);
  add(box(2.9, 2.45, 1.2, 0.25, 4), shell, 0, middle - 0.03, -0.8);
  for (let i = 0; i < 12; i++)
    add(box(2.1, 0.03, 0.05, 0.01, 1), dark, 0, middle + 1.19, -1.2 + i * 0.09);
  const tube = middle + 0.2;
  add(funnel([3, 2.32, 0.18], 0.995, [2.74, 2.06, 0.12], 0.76), shade, 0, tube);
  add(funnel([2.75, 2.07, 0.12], 0.765, [2.66, 1.98, 0.1], 0.7), dark, 0, tube);
  // Chin: speaker, name plate, light
  for (let i = 0; i < 8; i++)
    add(box(0.045, 0.16, 0.04, 0.012, 1), dark, 0.66 + i * 0.09, 1.21, 0.99);
  add(box(0.1, 0.1, 0.05, 0.02), light(), 1.52, 1.21, 0.985);
  // Name plate: dark, in a metal frame
  const metal = plastic("#cfc6b4", 0.3, { metalness: 0.9 });
  const [plateX, plateY] = [-1.17, 1.225];
  add(box(0.96, 0.47, 0.05, 0.022, 4), metal, plateX, plateY, 0.99);
  add(box(0.89, 0.4, 0.05, 0.015), dark, plateX, plateY, 0.997);
  join();
  // The logo keeps its own colours, whatever the light.
  const logoMap = new THREE.Texture(logo);
  logoMap.colorSpace = THREE.SRGBColorSpace;
  logoMap.anisotropy = 8;
  logoMap.needsUpdate = true;
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.69, 0.31),
    new THREE.MeshBasicMaterial({
      map: logoMap,
      transparent: true,
      toneMapped: false,
    }),
  );
  plate.position.set(plateX, plateY, 1.025);
  group.add(plate);

  // Picture tube
  const map = screenTexture(picture);
  const glass = new THREE.PlaneGeometry(2.72, 2.04, 28, 21);
  const points = glass.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const a = points.getX(i) / 1.36;
    const b = points.getY(i) / 1.02;
    points.setZ(i, 0.12 * (1 - (a * a + b * b) / 2));
  }
  const uniforms = {
    t: { value: map },
    time: { value: 0 },
    on: { value: 1 },
  };
  const screen = new THREE.Mesh(
    glass,
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader }),
  );
  screen.position.set(0, tube, 0.7);
  group.add(screen);

  return { group, screen, map, uniforms };
}
