import * as THREE from "three";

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
  shell: "#d3c6ab",
  shade: "#a89a7e",
  orange: "#f28c18",
};

export const light = () =>
  plastic(colors.orange, 0.4, { emissive: "#ff7a00", emissiveIntensity: 1.6 });

/** Returns a helper that adds shapes to the group at a position. */
export const adder =
  (group: THREE.Group) =>
  (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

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
