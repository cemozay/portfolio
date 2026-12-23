import styles from "./Wire.module.css";

const [INK, CASE, SHADE] = ["#1c1210", "#e9dcc0", "#b9a684"];
const [ORANGE, FLAME, RED] = ["#ff9d1c", "#ff6207", "#d9341c"];
const [TEAL, DEEP, PAPER] = ["#2f9c86", "#1d6b5c", "#fff5e3"];

type Box = [x: number, y: number, w: number, h: number, color: string];

const MINE: Box[] = [
  [2, 0, 21, 16, INK],
  [3, 1, 19, 14, CASE],
  [3, 14, 19, 1, SHADE],
  [5, 3, 15, 9, INK],
  [7, 5, 9, 1, ORANGE],
  [7, 7, 9, 1, FLAME],
  [7, 9, 5, 1, RED],
  [0, 16, 25, 7, INK],
  [1, 17, 23, 5, CASE],
  [1, 21, 23, 1, SHADE],
  [13, 18, 8, 1, INK],
  [3, 18, 2, 1, ORANGE],
];
const YOURS: Box[] = [
  [2, 2, 21, 15, INK],
  [3, 3, 19, 13, TEAL],
  [3, 15, 19, 1, DEEP],
  [5, 5, 15, 8, PAPER],
  [7, 7, 7, 1, INK],
  [7, 9, 10, 1, INK],
  [0, 17, 25, 6, INK],
  [1, 18, 23, 4, TEAL],
  [1, 21, 23, 1, DEEP],
  [3, 19, 15, 1, DEEP],
];
const draw = (boxes: Box[]) =>
  boxes.map(([x, y, width, height, fill]) => (
    <rect key={`${x} ${y}`} {...{ x, y, width, height, fill }} />
  ));

/** My computer and the visitor's, joined by the cable that also carries the
 * apps to the phone. Pointing at a link beside it sends a light along. */
export default function Wire() {
  return (
    <div className={styles.wire} aria-hidden="true">
      <svg viewBox="0 0 25 23">{draw(MINE)}</svg>
      <div className={styles.cable}>
        <i />
      </div>
      <svg viewBox="0 0 25 23">{draw(YOURS)}</svg>
    </div>
  );
}
