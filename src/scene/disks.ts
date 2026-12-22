// The disks' way from the desk into the computer and back.
import * as THREE from "three";
import { appIds, type AppId } from "@/data/site";
import { SLOT } from "./computer";
import { lerp } from "./core";
import { makeDisk } from "./desk";

/** Where each disk lies: its place, and how it is turned. */
const places: Record<AppId, { at: [number, number, number]; turn: number[] }> =
  {
    frames: { at: [-3.4, 0.13, 3.05], turn: [0.03, 0.4, 0.04] },
    wappi: { at: [-3.75, 0.035, 2.45], turn: [0, -0.14, 0] },
  };
const SPEED = 1.5;
/** How much of the way is through the air; the rest is into the slot. */
const AIR = 0.7;

export function makeDisks(
  computer: THREE.Object3D,
  titles: Record<AppId, string>,
) {
  const group = new THREE.Group();
  const spot = (z: number) =>
    computer.localToWorld(new THREE.Vector3(SLOT.x, SLOT.y, SLOT.z + z));
  computer.updateWorldMatrix(true, false);
  const before = spot(1.2);
  const inside = spot(-0.47);
  const level = computer.getWorldQuaternion(new THREE.Quaternion());

  const disks = appIds.map((app) => {
    const object = makeDisk(app, titles[app]);
    group.add(object);
    const { at, turn } = places[app];
    const [a, b, c] = turn;
    return {
      app,
      object,
      way: 0,
      rest: new THREE.Vector3(...at),
      lying: new THREE.Quaternion().setFromEuler(new THREE.Euler(a, b, c)),
    };
  });

  function put({ object, way, rest, lying }: (typeof disks)[number]) {
    const k = Math.min(1, way / AIR);
    const smooth = k * k * (3 - 2 * k);
    object.position.lerpVectors(rest, before, smooth);
    object.position.y += Math.sin(smooth * Math.PI) * 1.1;
    object.quaternion.slerpQuaternions(lying, level, smooth);
    if (way > AIR)
      object.position.lerpVectors(before, inside, (way - AIR) / (1 - AIR));
  }
  disks.forEach(put);

  // Only Frames is copied while the visitor watches, so only its disk moves.
  const frames = disks.find(({ app }) => app === "frames")!;

  return {
    group,
    /** Whether the Frames disk is all the way in. */
    get inside() {
      return frames.way > 0.97;
    },
    /** Moves the Frames disk towards how far in it should be, from 0 to 1.
     * Says whether it moved. */
    move(goal: number, seconds: number) {
      if (Math.abs(goal - frames.way) < 0.0005) return false;
      const step = Math.min(1, (SPEED * seconds) / Math.abs(goal - frames.way));
      frames.way = lerp(frames.way, goal, step);
      put(frames);
      return true;
    },
  };
}
