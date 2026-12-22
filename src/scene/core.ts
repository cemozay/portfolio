import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Black and white, or color. Also the index of the matching picture. */
export type Tone = 0 | 1;
export type Picture = HTMLCanvasElement;

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export const draw2d = (canvas: HTMLCanvasElement) =>
  canvas.getContext("2d", { willReadFrequently: true })!;

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** A canvas whose colors reach the screen unchanged. */
export function screenTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export const plastic = (
  color: string,
  roughness: number,
  extra: THREE.MeshStandardMaterialParameters = {},
) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

export const colors = {
  shell: "#dccaa6",
  shade: "#c4b08a",
  dark: "#17130f",
  orange: "#f0800f",
};

export const light = () =>
  plastic("#ffa629", 0.4, { emissive: "#ff7a00", emissiveIntensity: 1.6 });

export const box = (
  w: number,
  h: number,
  d: number,
  radius: number,
  detail = 3,
) => new RoundedBoxGeometry(w, h, d, detail, radius);

/** A flat shape made thick, with soft edges. It grows towards the viewer. */
export const slab = (shape: THREE.Shape, depth: number, bevel: number) =>
  new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 14,
  });

type Size = [w: number, h: number, radius: number];

/** A sloping wall between two rounded outlines, like a screen's frame. */
export function funnel(outer: Size, front: number, inner: Size, back: number) {
  const a = roundedShape(...outer).getSpacedPoints(120);
  const b = roundedShape(...inner).getSpacedPoints(120);
  const points = a.flatMap((p, i) => [p.x, p.y, front, b[i].x, b[i].y, back]);
  const index = [];
  for (let i = 0; i < a.length - 1; i++) {
    const k = i * 2;
    index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  const uv = new Array((points.length / 3) * 2).fill(0);
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Collects shapes and joins those of one material into one mesh, so an object
 * of a hundred parts is drawn in a few steps.
 */
export function parts(group: THREE.Object3D) {
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  return {
    add(
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      x = 0,
      y = 0,
      z = 0,
    ) {
      const loose = geometry.index ? geometry.toNonIndexed() : geometry;
      loose.translate(x, y, z);
      byMaterial.set(material, [...(byMaterial.get(material) ?? []), loose]);
    },
    join() {
      for (const [material, shapes] of byMaterial) {
        const mesh = new THREE.Mesh(mergeGeometries(shapes), material);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
        shapes.forEach((shape) => shape.dispose());
      }
      byMaterial.clear();
    },
  };
}

/** A bent tube through the given points, and the line in its middle. */
export function tube(points: number[][], radius: number, steps: number) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((point) => new THREE.Vector3(...point)),
  );
  return { curve, geometry: new THREE.TubeGeometry(curve, steps, radius, 8) };
}

/** A picture printed on something. */
export function print(
  w: number,
  h: number,
  size: [number, number],
  paint: (x: CanvasRenderingContext2D) => void,
) {
  const canvas = makeCanvas(...size);
  paint(canvas.getContext("2d")!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.7 }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

export function roundedShape(w: number, h: number, r: number) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/** Turns a picture into black and white dots, the way early Macs did (Atkinson). */
export function dither(source: Picture, contrast: number, lift = 0): Picture {
  const { width: w, height: h } = source;
  const out = makeCanvas(w, h);
  const context = draw2d(out);
  const { data } = draw2d(source).getImageData(0, 0, w, h);
  const grey = new Float32Array(w * h);
  for (let i = 0; i < grey.length; i++) {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    const value = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    grey[i] = (value - 0.5) * contrast + 0.5 + lift;
  }
  const spread = [
    [1, 0],
    [2, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
    [0, 2],
  ];
  const image = context.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const on = grey[i] > 0.5;
      const error = (grey[i] - (on ? 1 : 0)) / 8;
      image.data.set(on ? [240, 243, 246, 255] : [20, 21, 26, 255], i * 4);
      for (const [a, b] of spread)
        if (x + a >= 0 && x + a < w && y + b < h) grey[i + a + b * w] += error;
    }
  context.putImageData(image, 0, 0);
  return out;
}
