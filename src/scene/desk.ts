// The desk and the small things on it: the mouse, the cables and a disk per app.
import * as THREE from "three";
import type { AppId } from "@/data/site";
import {
  box,
  colors,
  makeCanvas,
  parts,
  plastic,
  print,
  roundedShape,
  slab,
} from "./core";

/** The desk's top, which fades out at its edges so that it melts into the page. */
export function makeDesk() {
  const wood = makeCanvas(1024, 1024);
  const x = wood.getContext("2d")!;
  x.fillStyle = "#4a2b17";
  x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 420; i++) {
    const dark = Math.random() < 0.6;
    x.strokeStyle = `rgba(${dark ? "34,12,4" : "128,78,42"},${Math.random() * 0.17})`;
    x.lineWidth = 0.6 + Math.random() * 2.6;
    let y = Math.random() * 1024;
    x.beginPath();
    x.moveTo(0, y);
    for (let k = 128; k <= 1024; k += 128)
      x.lineTo(k, (y += (Math.random() - 0.5) * 6));
    x.stroke();
  }
  const map = new THREE.CanvasTexture(wood);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
  map.repeat.set(4, 2);
  map.anisotropy = 8;

  const fade = makeCanvas(256, 256);
  const f = fade.getContext("2d")!;
  const across = f.createLinearGradient(0, 0, 256, 0);
  const down = f.createLinearGradient(0, 0, 0, 256);
  for (const [at, value] of [
    [0, 0],
    [0.22, 255],
    [0.78, 255],
    [1, 0],
  ])
    across.addColorStop(at, `rgb(${value},${value},${value})`);
  // Far away at the top, towards the visitor at the bottom.
  for (const [at, value] of [
    [0, 0],
    [0.12, 0],
    [0.5, 235],
    [0.8, 255],
    [1, 0],
  ])
    down.addColorStop(at, `rgb(${value},${value},${value})`);
  f.fillStyle = across;
  f.fillRect(0, 0, 256, 256);
  f.globalCompositeOperation = "multiply";
  f.fillStyle = down;
  f.fillRect(0, 0, 256, 256);

  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 20).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      map,
      alphaMap: new THREE.CanvasTexture(fade),
      transparent: true,
      roughness: 0.5,
    }),
  );
  desk.position.set(6.5, 0, -0.5);
  desk.receiveShadow = true;
  return desk;
}

/** The mouse, and the cables between it, the keyboard and the computer. */
export function makeMouse() {
  const group = new THREE.Group();
  const { add, join } = parts(group);
  const shell = plastic(colors.shell, 0.6);
  const shade = plastic(colors.shade, 0.65);
  const dark = plastic(colors.dark, 0.6);
  const turned = (geometry: THREE.BufferGeometry) => geometry.rotateY(-0.16);
  const [x, z] = [2.72, 2.55];
  add(turned(box(0.8, 0.28, 1.15, 0.12, 5)), shell, x, 0.17, z);
  add(turned(box(0.82, 0.02, 0.98, 0.008, 1)), dark, x, 0.12, z);
  add(
    turned(box(0.52, 0.05, 0.36, 0.022).translate(0, 0, -0.3)),
    shade,
    x,
    0.305,
    z,
  );

  const cable = (points: number[][], radius: number, steps: number) => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((point) => new THREE.Vector3(...point)),
    );
    add(new THREE.TubeGeometry(curve, steps, radius, 8), shade);
  };
  cable(
    [
      [2.63, 0.15, 2],
      [2.35, 0.05, 1.6],
      [2.62, 0.04, 1],
      [2.25, 0.05, 0.3],
      [1.9, 0.3, -0.5],
    ],
    0.03,
    60,
  );
  join();
  return group;
}

const labels: Record<AppId, { disk: string; stripe: string }> = {
  frames: { disk: "#e0300c", stripe: "#ff5f14" },
  wappi: { disk: "#1d6d66", stripe: "#0e7f78" },
};

/** A disk, lying flat with its label up and its metal shutter at the far end. */
export function makeDisk(app: AppId, name: string) {
  const group = new THREE.Group();
  const { add, join } = parts(group);
  const { disk, stripe } = labels[app];
  const flat = -Math.PI / 2;
  const body = slab(roundedShape(1, 1.04, 0.05), 0.045, 0.01);
  add(body.rotateX(flat), plastic(disk, 0.45), 0, -0.022, 0);
  const metal = plastic("#c9c2b4", 0.3, { metalness: 0.9 });
  add(box(0.5, 0.07, 0.32, 0.01, 1), metal, 0.05, 0, -0.37);
  add(
    box(0.12, 0.073, 0.2, 0.008, 1),
    plastic(colors.dark, 0.6),
    0.16,
    0,
    -0.37,
  );
  join();
  const label = print(0.8, 0.52, [400, 260], (x) => {
    x.fillStyle = "#fdf6e6";
    x.fillRect(0, 0, 400, 260);
    x.fillStyle = stripe;
    x.fillRect(0, 0, 400, 46);
    x.fillStyle = "#1c1210";
    x.font = '76px "Departure Mono"';
    x.fillText(name, 26, 142);
    x.fillRect(26, 178, 348, 3);
    x.fillRect(26, 214, 348, 3);
  });
  label.rotation.x = flat;
  label.position.set(0, 0.037, 0.2);
  group.add(label);
  return group;
}
