// Where the camera stands. A view is framed by a place on the page: its middle
// lands on `x, y`, with `unit` pixels for each unit of the scene. The page's
// CSS sets those through the still pictures, so pictures and 3D always match.
import * as THREE from "three";
import { lerp } from "./core";

export interface Frame {
  x: number;
  y: number;
  unit: number;
}

export interface View extends Frame {
  look: THREE.Vector3;
  /** From the middle of the view to the camera. */
  away: THREE.Vector3;
}

const FIELD = 26;

const poses = {
  computer: { look: [-0.35, 1.72, 1], away: [0.2, 3.1, 13.8] },
  drive: { look: [0.1, 1.95, 1.7], away: [-0.7, 2.3, 9.2] },
  phone: { look: [13, 1.98, 1.5], away: [-0.4, 1.5, 11.5] },
} as const;

export const viewOf = (name: keyof typeof poses, frame: Frame): View => ({
  ...frame,
  look: new THREE.Vector3(...poses[name].look),
  away: new THREE.Vector3(...poses[name].away),
});

/** Part of the way from one view to another, a little further back between. */
export function between(a: View, b: View, k: number): View {
  const further = 1 + 0.35 * Math.sin(k * Math.PI);
  return {
    x: lerp(a.x, b.x, k),
    y: lerp(a.y, b.y, k),
    unit: Math.exp(lerp(Math.log(a.unit), Math.log(b.unit), k)) / further,
    look: a.look.clone().lerp(b.look, k),
    away: a.away.clone().lerp(b.away, k),
  };
}

/** The same view with the visitor's head moved a little, as their pointer is. */
export const lean = (view: View, x: number, y: number): View => ({
  ...view,
  away: view.away.clone().add(new THREE.Vector3(x * 0.7, y * -0.4, 0)),
});

/** Points the camera, on a canvas of this size. */
export function aim(
  camera: THREE.PerspectiveCamera,
  { look, away, x, y, unit }: View,
  width: number,
  height: number,
) {
  camera.fov = FIELD;
  camera.aspect = width / height;
  camera.position.copy(look).add(away);
  camera.lookAt(look);
  const seen = 2 * away.length() * Math.tan((FIELD * Math.PI) / 360);
  camera.zoom = (unit * seen) / height;
  camera.setViewOffset(
    width,
    height,
    width / 2 - x,
    height / 2 - y,
    width,
    height,
  );
}
