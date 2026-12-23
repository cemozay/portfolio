// The cable from the computer to the phone's stand, and the light that runs
// along it when an app is sent to the phone.
import * as THREE from "three";
import { colors, makeCanvas, plastic, tube } from "./core";

/** How much of the cable the light covers. */
const LENGTH = 0.09;

/** The way over the desk: out of the computer's back, behind the mouse. */
const way = [
  [1.7, 0.32, -0.9],
  [2.7, 0.07, -0.75],
  [4.3, 0.045, 0.35],
  [6.2, 0.045, 1.25],
  [8.2, 0.045, 0.75],
  [10.2, 0.045, 1.35],
  [11.6, 0.045, 1.75],
  [12.6, 0.12, 1.45],
];

/** A soft spot of light, along the cable or lying on the desk. */
function glow(width: number, height: number, round: boolean) {
  const canvas = makeCanvas(width, height);
  const x = canvas.getContext("2d")!;
  const [a, b] = [width / 2, height / 2];
  const fill = round
    ? x.createRadialGradient(a, b, 0, a, b, a)
    : x.createLinearGradient(0, 0, width, 0);
  if (round) {
    fill.addColorStop(0, "#fff");
    fill.addColorStop(0.4, "#555");
    fill.addColorStop(1, "#000");
  } else
    for (const [at, color] of [
      [0, "#000"],
      [0.35, "#fff"],
      [0.65, "#fff"],
      [1, "#000"],
    ] as const)
      fill.addColorStop(at, color);
  x.fillStyle = fill;
  x.fillRect(0, 0, width, height);
  return new THREE.CanvasTexture(canvas);
}

export function makeCable() {
  const group = new THREE.Group();
  const { geometry, curve } = tube(way, 0.045, 220);
  const run = glow(64, 4, false);
  run.repeat.x = 1 / LENGTH;
  const material = plastic(colors.shade, 0.65, {
    emissive: "#ff9a2e",
    emissiveIntensity: 0,
    emissiveMap: run,
  });
  const cable = new THREE.Mesh(geometry, material);
  cable.castShadow = cable.receiveShadow = true;

  // It lights up the desk around it too.
  const shine = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.5).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: "#ff7a1a",
      map: glow(128, 128, true),
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  shine.renderOrder = 1;
  group.add(cable, shine);

  return {
    group,
    /** Puts the light part of the way along, from 0 to 1, or takes it away. */
    light(k: number | null) {
      // It comes out of the computer and goes into the stand, not all at once.
      const amount = k === null ? 0 : Math.min(1, k / 0.06, (1 - k) / 0.04);
      material.emissiveIntensity = 3.2 * amount;
      shine.material.opacity = 0.5 * amount;
      if (k === null) return;
      run.offset.x = 0.5 - k / LENGTH;
      curve.getPointAt(k, shine.position);
      shine.position.y = 0.012;
    },
  };
}
