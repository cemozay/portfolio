import * as THREE from "three";
import {
  box,
  colors,
  makeCanvas,
  parts,
  plastic,
  roundedShape,
  slab,
} from "./core";

const KEY = 0.25;
const ACROSS = 14.7;
const LETTERS = [
  "`1234567890-=",
  "QWERTYUIOP[]\\",
  "ASDFGHJKL;'",
  "ZXCVBNM,./",
];
/** The wide keys that begin and end each row, and how wide the first ones are. */
const SIDES: [string, number, string][] = [
  ["", 1.7, ""],
  ["tab", 1.7, ""],
  ["caps", 1.8, "return"],
  ["shift", 2.3, "shift"],
];
const LAST_ROW: [string, number][] = [
  ["option", 1.5],
  ["cmd", 1.6],
  [" ", 7.6],
  ["cmd", 1.6],
  ["enter", 2.4],
];

interface Key {
  label: string;
  width: number;
  x: number;
  z: number;
}

function layout() {
  const keys: Key[] = [];
  const row = (cells: [string, number][], line: number) => {
    let left = 0;
    for (const [label, width] of cells) {
      const x = (left + width / 2 - ACROSS / 2) * KEY;
      keys.push({ label, width, x, z: (line - 2) * KEY });
      left += width;
    }
  };
  LETTERS.forEach((letters, line) => {
    const [first, width, last] = SIDES[line];
    const cells: [string, number][] = [[first, width]];
    for (const letter of letters) cells.push([letter, 1]);
    const rest = ACROSS - width - letters.length;
    if (rest > 0.3) cells.push([last, rest]);
    row(cells, line);
  });
  row(LAST_ROW, 4);
  return keys;
}

/** A key's cap: narrower at the top, with a slight dip. */
function cap(width: number) {
  const w = width * KEY;
  const geometry = box(w - 0.02, 0.17, KEY - 0.02, 0.035, 2);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    if (points.getY(i) <= 0) continue;
    const x = points.getX(i);
    points.setX(i, Math.sign(x) * Math.max(0, Math.abs(x) - 0.032));
    points.setZ(i, points.getZ(i) * 0.77 - 0.008);
    points.setY(i, points.getY(i) - 0.012 * (1 - (x / (w / 2)) ** 2));
  }
  geometry.computeVertexNormals();
  return geometry;
}

export type Keyboard = ReturnType<typeof makeKeyboard>;

export function makeKeyboard() {
  const group = new THREE.Group();
  const { add, join } = parts(group);
  const shell = plastic(colors.shell, 0.6);
  const dark = plastic(colors.dark, 0.6);
  const wide = plastic("#a99772", 0.55);
  const orange = plastic(colors.orange, 0.45);
  const base = slab(roundedShape(3.86, 1.5, 0.1), 0.12, 0.05);
  add(base.rotateX(-Math.PI / 2), shell, 0, 0.05, 0);
  add(box(3.74, 0.08, 1.32, 0.03), dark, 0, 0.2, 0);

  const keys = layout();
  const letters = keys.filter((key) => key.width === 1);
  for (const key of keys) {
    if (key.width === 1) continue;
    const material = key.label === "return" || !key.label ? orange : wide;
    const plain = key.label === " " ? letterPlastic() : material;
    add(cap(key.width), plain, key.x, 0.3, key.z);
  }
  join();

  const caps = new THREE.InstancedMesh(cap(1), letterPlastic(), letters.length);
  caps.castShadow = caps.receiveShadow = true;
  group.add(caps);

  // The printed letters: one picture, a small square of it on each key.
  const CELL = 96;
  const SIDE = 8;
  const canvas = makeCanvas(CELL * SIDE, CELL * SIDE);
  const x = canvas.getContext("2d")!;
  x.fillStyle = "#2b231a";
  x.textAlign = "center";
  x.textBaseline = "middle";
  const corners: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const SIZE = 0.095;
  keys.forEach((key, i) => {
    const [column, line] = [i % SIDE, Math.floor(i / SIDE)];
    x.font = `${key.label.length > 1 ? 24 : 50}px "Departure Mono"`;
    x.fillText(key.label, (column + 0.5) * CELL, (line + 0.5) * CELL);
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      corners.push(
        key.x + (a * 2 - 1) * SIZE,
        0,
        key.z - 0.008 + (b * 2 - 1) * SIZE,
      );
      uv.push((column + a) / SIDE, 1 - (line + b) / SIDE);
    }
    const k = i * 4;
    index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  });
  const prints = new THREE.BufferGeometry();
  const position = new THREE.Float32BufferAttribute(corners, 3);
  prints.setAttribute("position", position);
  prints.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  prints.setIndex(index);
  prints.computeVertexNormals();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const labels = new THREE.Mesh(
    prints,
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6 }),
  );
  group.add(labels);

  const matrix = new THREE.Matrix4();
  /** Holds down the key with this letter, or none with null. */
  function press(letter: string | null) {
    letters.forEach((key, i) => {
      const down = key.label === letter;
      caps.setMatrixAt(
        i,
        matrix.makeTranslation(key.x, down ? 0.26 : 0.3, key.z),
      );
    });
    caps.instanceMatrix.needsUpdate = true;
    keys.forEach((key, i) => {
      const y = key.width === 1 && key.label === letter ? 0.342 : 0.382;
      for (let k = 0; k < 4; k++) position.setY(i * 4 + k, y);
    });
    position.needsUpdate = true;
  }
  press(null);

  return { group, press };
}

const letterPlastic = () => plastic("#eee3ca", 0.52);
