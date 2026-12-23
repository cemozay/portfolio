// Draws what the 3D screens show in the way of an old computer: each app's
// screens on the phone, and the portrait on the computer. Coarse pixels, the
// site's pixel font and 16 colours a picture; photographs and posters come from
// the real screenshots. Run it after changing one: `npm run pixels`.
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const IMAGES = "public/images";
const FONT =
  "node_modules/@fontsource/departure-mono/files/departure-mono-latin-400-normal.woff2";

const data = async (file, type) =>
  `data:${type};base64,${(await readFile(file)).toString("base64")}`;

const SHOTS = {
  frames: ["friends", "review", "diary", "lists"],
  wappi: ["warehouse", "requests", "calendar", "directory"],
};

/** Runs in a browser, which has the canvas and the font. */
async function paint({ shots, portrait, font }) {
  document.fonts.add(await new FontFace("Pixels", `url(${font})`).load());
  const load = async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  };

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  /** A picture of w by h pixels that ends up in 16 colours, `ui` among them. */
  function board(w, h, ui) {
    const color = new Float32Array(w * h * 3);
    /** Which pixels are part of a photograph and still need their colour. */
    const photo = new Uint8Array(w * h);
    const put = (x, y, c, isPhoto = 0) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      color.set(c, (y * w + x) * 3);
      photo[y * w + x] = isPhoto;
    };
    const rect = (x, y, wide, high, c) => {
      for (let b = y; b < y + high; b++)
        for (let a = x; a < x + wide; a++) put(a, b, rgb(c));
    };
    /** With its corners cut, as old computers drew round ones. */
    const card = (x, y, wide, high, c, cut = 2) => {
      for (let b = 0; b < high; b++)
        for (let a = 0; a < wide; a++) {
          const corner = Math.min(a, wide - 1 - a) + Math.min(b, high - 1 - b);
          if (corner >= cut) put(x + a, y + b, rgb(c));
        }
    };
    const inDisc = (a, b, r) =>
      (a + 0.5 - r) ** 2 + (b + 0.5 - r) ** 2 <= r * r;
    const disc = (x, y, r, c) => {
      for (let b = 0; b < 2 * r; b++)
        for (let a = 0; a < 2 * r; a++)
          if (inDisc(a, b, r)) put(x + a, y + b, rgb(c));
    };
    const text = (words, x, y, c, { size = 11, align = "left" } = {}) => {
      // The browser blurs letters this small, so draw them 8 times as big and
      // take the middle of each block.
      const [across, down] = [(w + 40) * 8, 40 * 8];
      const sheet = new OffscreenCanvas(across, down);
      const pen = sheet.getContext("2d", { willReadFrequently: true });
      pen.font = `${size * 8}px Pixels`;
      const wide = Math.round(pen.measureText(words).width / 8);
      const from = align === "center" ? x - Math.floor(wide / 2) : x;
      pen.fillText(words, 0, 30 * 8);
      const { data } = pen.getImageData(0, 0, across, down);
      for (let b = 0; b < 40; b++)
        for (let a = 0; a < w + 40; a++)
          if (data[((b * 8 + 4) * across + a * 8 + 4) * 4 + 3] > 127)
            put(from + a, y + b - 30, rgb(c));
      return from + wide;
    };
    const icon = (rows, x, y, c) =>
      rows.forEach((row, b) =>
        [...row].forEach((dot, a) => dot === "#" && put(x + a, y + b, rgb(c))),
      );
    /** Part of a real picture. `dim` darkens it from top to bottom. */
    const picture = (image, [sx, sy, sw, sh], x, y, wide, high, more = {}) => {
      const { round = false, cut = 0, dim = () => 1, vivid = 1.2 } = more;
      const sheet = new OffscreenCanvas(wide, high);
      const pen = sheet.getContext("2d", { willReadFrequently: true });
      pen.imageSmoothingQuality = "high";
      pen.filter = `saturate(${vivid}) contrast(1.08)`;
      pen.drawImage(image, sx, sy, sw, sh, 0, 0, wide, high);
      const { data } = pen.getImageData(0, 0, wide, high);
      for (let b = 0; b < high; b++)
        for (let a = 0; a < wide; a++) {
          const corner = Math.min(a, wide - 1 - a) + Math.min(b, high - 1 - b);
          if (corner < cut || (round && !inDisc(a, b, wide / 2))) continue;
          const i = (b * wide + a) * 4;
          const k = dim(b / high);
          put(x + a, y + b, [data[i] * k, data[i + 1] * k, data[i + 2] * k], 1);
        }
    };

    /** Chooses the colours the photographs still need, and draws them in dots. */
    function finish() {
      const far = (p, c) =>
        3 * (p[0] - c[0]) ** 2 +
        4 * (p[1] - c[1]) ** 2 +
        2 * (p[2] - c[2]) ** 2;
      const nearest = (p, all) => {
        let best = 0;
        for (let i = 1; i < all.length; i++)
          if (far(p, all[i]) < far(p, all[best])) best = i;
        return best;
      };
      const fixed = ui.map(rgb);
      const colors = [...fixed];
      const points = [];
      for (let i = 0; i < photo.length; i++)
        if (photo[i]) points.push([...color.subarray(i * 3, i * 3 + 3)]);
      if (points.length) {
        if (!colors.length) colors.push([...points[0]]);
        // Start with whatever differs most from the colours so far.
        while (colors.length < 16) {
          let worst = points[0];
          let most = -1;
          for (let i = 0; i < points.length; i += 3) {
            const d = far(points[i], colors[nearest(points[i], colors)]);
            if (d > most) [most, worst] = [d, points[i]];
          }
          colors.push([...worst]);
        }
        for (let round = 0; round < 24; round++) {
          const sums = colors.map(() => [0, 0, 0, 0]);
          for (const p of points) {
            const sum = sums[nearest(p, colors)];
            for (let i = 0; i < 3; i++) sum[i] += p[i];
            sum[3]++;
          }
          for (let i = fixed.length; i < 16; i++)
            if (sums[i][3])
              colors[i] = sums[i].slice(0, 3).map((n) => n / sums[i][3]);
        }
      }
      const out = new ImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const p = color.subarray(i * 3, i * 3 + 3);
          const c = colors[nearest(p, colors)].map(Math.round);
          out.data.set([...c, 255], i * 4);
          if (!photo[i]) continue;
          // What the colour is off by goes to the pixels around it.
          for (const [a, b, part] of [
            [1, 0, 7],
            [-1, 1, 3],
            [0, 1, 5],
            [1, 1, 1],
          ]) {
            const j = i + b * w + a;
            if (x + a < 0 || x + a >= w || y + b >= h || !photo[j]) continue;
            for (let n = 0; n < 3; n++)
              color[j * 3 + n] += ((p[n] - c[n]) * part * 0.72) / 16;
          }
        }
      const sheet = document.createElement("canvas");
      sheet.width = w;
      sheet.height = h;
      sheet.getContext("2d").putImageData(out, 0, 0);
      return sheet.toDataURL("image/png");
    }
    return { rect, card, disc, text, icon, picture, finish };
  }

  const rows = (drawing) => drawing.trim().split(/\s+/);
  const ICONS = Object.fromEntries(
    Object.entries({
      home: `.....#..... ....###.... ...##.##... ..##...##.. .##.....##. ##.......##
        .#.......#. .#..###..#. .#..#.#..#. .#..#.#..#. .####.####.`,
      search: `..####..... .#....#.... #......#... #......#... #......#...
        #......#... .#....#.... ..####.#... .......###. ........### .........##`,
      needle: `.....## ...###. ..##.#. .#.##.. .###... ##.....`,
      heart: `..##...##.. .#..#.#..#. #....#....# #.........# #.........#
        .#.......#. ..#.....#.. ...#...#... ....#.#.... .....#.....`,
      loved: `.##.##. ####### ####### .#####. ..###.. ...#...`,
      star: `...#... ...#... ####### .#####. ..###.. .##.##. .#...#.`,
      half: `...#... ...#... ####... .###... ..##... .##.... .#.....`,
      comment: `..#######.. .#.......#. #.........# #.........# #.........#
        #.........# .#.......#. ..##..###.. ..#.##..... ..##.......`,
      back: `....## ...##. ..##.. .##... ##.... .##... ..##.. ...##. ....##`,
      down: `#.....# .#...#. ..#.#.. ...#...`,
      more: `## ## .. .. ## ## .. .. ## ##`,
      person: `...###... ..#...#.. ..#...#.. ..#...#.. ...###... .........
        ..#####.. .#.....#. #.......# #########`,
      clock: `...#####... .##.....##. .#...#...#. #....#....# #....#....#
        #....###..# #.........# #.........# .#.......#. .##.....##. ...#####...`,
      calendar: `..#.....#.. ########### #.........# ########### #.........#
        #.#.#.#.#.# #.........# #.#.#.#.#.# #.........# ###########`,
      bookmark: `######## #......# #......# #......# #......# #......#
        #......# #..##..# #.#..#.# ##....##`,
      favourite: `.....#..... ....#.#.... ....#.#.... ####...#### .#.......#.
        ..#.....#.. ..#..#..#.. .#.##.##.#. .##.....##.`,
      notes: `####### ....... ####### ....... ####...`,
      done: `#########.. #.......### #......##.# #.....##..# #.#..##...#
        #.####....# #..##.....# #.........# #.........# ###########`,
      swap: `.......#... .......##.. ##########. ########### .......##..
        ...#....... ..##....... ########### .########## ..##....... ...#.......`,
      check: `.........## ........### .......###. ##....###.. ###..###...
        .######.... ..####..... ...##......`,
      archive: `########### ########### ........... .#########. .###...###.
        .#########. .#########. .#########. .#########.`,
      money: `############# #...........# #.#..###..#.# #...#####...#
        #...#####...# #.#..###..#.# #...........# #############`,
      hourglass: `######### .#.....#. .#.....#. ..#####.. ...###... ....#....
        ...#.#... ..#.#.#.. .#.###.#. .#######. #########`,
      card: `############# #...........# ############# ############# #...........#
        #.####......# #...........# #############`,
      bell: `.....#..... ...#####... ..#.....#.. ..#.....#.. ..#.....#..
        ..#.....#.. .#.......#. #.........# ########### ....###....`,
      box: `.....#..... ...#####... .#########. #.#######.# ###.###.###
        #####.##### #####.##### #####.##### #####.##### .####.####. ...##.##...`,
      house: `.....#..... ....###.... ...#####... ..#######.. .#########. ###########
        .#########. .####.####. .###...###. .###...###. .###...###.`,
    }).map(([name, drawing]) => [name, rows(drawing)]),
  );

  const W = 213;
  const H = 314;
  const done = {};
  const images = {};
  for (const [name, src] of Object.entries(shots))
    images[name] = await load(src);

  // ---- Frames: on black
  {
    const [BLACK, LINE, GRAY, WHITE] = [
      "#0c0a0b",
      "#322c2e",
      "#a19a98",
      "#fdf6ea",
    ];
    const [ORANGE, GREEN, RED, BROWN] = [
      "#ff6207",
      "#3fcf74",
      "#f23b4b",
      "#6b2a0a",
    ];
    const ui = [BLACK, LINE, GRAY, WHITE, ORANGE, GREEN, RED, BROWN];
    const { friends, review, diary, lists } = images;
    /** Places are given as on the real screenshots, 640 wide. */
    const LEO = [25, 88, 62, 62];
    const LOGO = [25, 526, 62, 62];
    const SINTEL = [119, 259, 99, 151];
    const SPRING = [100, 164, 99, 151];
    const start = () => {
      const b = board(W, H, ui);
      b.rect(0, 0, W, H, BLACK);
      return b;
    };
    const stars = (b, count, x, y, loved) => {
      for (let i = 0; i < 5; i++) {
        b.icon(ICONS.star, x + i * 9, y, i < count ? GREEN : LINE);
        if (count - i === 0.5) {
          b.icon(ICONS.star, x + i * 9, y, LINE);
          b.icon(ICONS.half, x + i * 9, y, GREEN);
        }
      }
      if (loved) b.icon(ICONS.loved, x + 50, y + 1, RED);
    };
    const button = (b, icon, x, y) => {
      b.disc(x, y, 10, LINE);
      b.disc(x + 1, y + 1, 9, BLACK);
      const drawing = ICONS[icon];
      const left = icon === "back" ? 6 : 9;
      b.icon(drawing, x + left, y + 10 - Math.round(drawing.length / 2), WHITE);
    };

    {
      const b = start();
      b.text("For You", 32, 18, WHITE);
      b.icon(ICONS.down, 86, 13, GRAY);
      b.text("Following", 130, 18, GRAY);
      b.rect(0, 27, W, 1, LINE);
      b.rect(28, 25, 68, 3, ORANGE);
      const post = (y, face, name, handle, lines, poster, title, year, n) => {
        b.picture(friends, face, 6, y, 22, 22, { round: true });
        b.text(name, 34, y + 10, WHITE);
        b.text(handle, 34 + name.length * 7 + 5, y + 10, GRAY);
        b.text("7 Dec", 172, y + 10, GRAY);
        lines.forEach((line, i) => b.text(line, 34, y + 26 + i * 14, WHITE));
        b.card(34, y + 61, 173, 62, LINE);
        b.card(35, y + 62, 171, 60, BLACK);
        b.picture(...poster, 40, y + 66, 34, 52, { cut: 1 });
        b.text(title, 82, y + 80, WHITE);
        b.text(year, 82, y + 95, GRAY);
        stars(b, n, 82, y + 102, true);
      };
      const said = [
        "The last five minutes",
        "wrecked me. A whole life",
        "in fourteen minutes.",
      ];
      const sintel = [friends, SINTEL];
      post(34, LEO, "Leo Hart", "@leohart", said, sintel, "Sintel", "2010", 5);
      b.icon(ICONS.comment, 34, 163, GRAY);
      b.text("2", 49, 172, GRAY);
      b.icon(ICONS.heart, 68, 163, GRAY);
      b.text("24", 83, 172, GRAY);
      b.rect(0, 179, W, 1, LINE);
      const saw = [
        "Every frame looks like a",
        "painting you could step",
        "into.",
      ];
      const spring = [diary, SPRING];
      post(185, LOGO, "Frames", "@frames", saw, spring, "Spring", "2019", 4.5);
      b.rect(0, 286, W, 28, BLACK);
      b.rect(0, 286, W, 1, LINE);
      b.icon(ICONS.home, 21, 294, GRAY);
      b.icon(ICONS.search, 74, 294, GRAY);
      b.disc(126, 292, 7, WHITE);
      b.icon(ICONS.needle, 130, 296, BLACK);
      b.disc(179, 292, 7, BROWN);
      b.text("D", 183, 303, ORANGE);
      done["frames/friends"] = b.finish();
    }
    {
      const b = start();
      b.picture(review, [0, 0, 640, 344], 0, 0, W, 114, {
        dim: (y) => 1 - Math.max(0, y - 0.55) * 1.3,
      });
      button(b, "back", 8, 9);
      button(b, "more", 185, 9);
      b.card(152, 88, 53, 81, BLACK, 0);
      b.picture(review, [461, 346, 153, 232], 153, 89, 51, 79, { cut: 1 });
      b.disc(7, 119, 13, BLACK);
      b.picture(friends, LEO, 8, 120, 24, 24, { round: true });
      b.text("Leo Hart", 40, 130, WHITE);
      b.text("@leohart", 40, 143, GRAY);
      b.text("Sintel", 8, 170, WHITE, { size: 22 });
      stars(b, 5, 8, 178, true);
      b.text("Watched Dec 7, 2026", 8, 199, GRAY);
      [
        "The last five minutes",
        "wrecked me. A whole life in",
        "fourteen minutes.",
      ].forEach((line, i) => b.text(line, 8, 217 + i * 14, WHITE));
      b.icon(ICONS.heart, 8, 252, GRAY);
      b.text("24", 23, 261, GRAY);
      b.rect(0, 268, W, 1, LINE);
      b.text("Comments", 8, 282, WHITE);
      b.text("2", 70, 282, GRAY);
      b.card(8, 288, 197, 22, LINE);
      b.card(9, 289, 195, 20, BLACK);
      b.disc(12, 292, 7, BROWN);
      b.text("D", 16, 303, ORANGE);
      b.text("Add a comment…", 32, 303, GRAY);
      b.card(165, 291, 36, 16, BROWN);
      b.text("Post", 169, 303, WHITE);
      done["frames/review"] = b.finish();
    }
    {
      const b = start();
      b.icon(ICONS.back, 14, 9, WHITE);
      b.text("Frames", 107, 13, WHITE, { align: "center" });
      b.text("5 reviews", 107, 25, GRAY, { align: "center" });
      b.icon(ICONS.more, 193, 9, WHITE);
      b.icon(ICONS.person, 9, 34, GRAY);
      b.icon(ICONS.clock, 48, 33, GRAY);
      b.icon(ICONS.calendar, 85, 34, WHITE);
      b.text("Diary", 101, 43, WHITE);
      b.icon(ICONS.bookmark, 156, 34, GRAY);
      b.icon(ICONS.favourite, 192, 34, GRAY);
      b.rect(0, 50, W, 1, LINE);
      b.rect(82, 48, 58, 3, ORANGE);
      [
        ["7", "MON", "Spring", "2019", 4.5, true],
        ["6", "SUN", "Coffee Run", "2020", 4, false],
        ["5", "SAT", "Sintel", "2010", 5, true],
        ["3", "THU", "Charge", "2022", 4, false],
        ["2", "WED", "Wing It!", "2023", 4, false],
      ].forEach(([day, name, film, year, n, loved], i) => {
        const y = 51 + i * 59;
        if (i) b.rect(8, y, 197, 1, LINE);
        b.text(day, 20, y + 23, WHITE, { size: 22, align: "center" });
        b.text(name, 20, y + 38, GRAY, { align: "center" });
        const top = 164 + i * 178.6;
        const high = Math.min(151, 942 - top);
        const part = Math.round((high / 151) * 51);
        b.picture(diary, [100, top, 99, high], 40, y + 4, 34, part, { cut: 1 });
        b.text(film, 84, y + 17, WHITE);
        b.text(year, 84, y + 31, GRAY);
        stars(b, n, 84, y + 38, loved);
        if (loved) b.icon(ICONS.notes, 146, y + 39, GRAY);
      });
      done["frames/diary"] = b.finish();
    }
    {
      const b = start();
      // Between the buttons and the title, where nothing is written on it.
      b.picture(lists, [100, 0, 440, 165], 0, 0, W, 62, {
        dim: (y) => 1 - Math.max(0, y - 0.6) * 1.6,
      });
      button(b, "back", 8, 9);
      button(b, "more", 185, 9);
      b.text("Short films,", 8, 80, WHITE, { size: 22 });
      b.text("ranked", 8, 103, WHITE, { size: 22 });
      b.picture(friends, LOGO, 6, 111, 18, 18, { round: true });
      b.text("Frames", 30, 124, WHITE);
      b.card(8, 135, 87, 16, LINE);
      b.text("Dec 4, 2026", 13, 147, WHITE);
      b.card(100, 135, 66, 16, LINE);
      b.text("15 items", 105, 147, WHITE);
      b.text("Open movies and silent", 8, 167, WHITE);
      b.text("classics, best first.", 8, 181, WHITE);
      b.icon(ICONS.heart, 8, 188, GRAY);
      b.text("28", 23, 197, GRAY);
      b.icon(ICONS.comment, 46, 188, GRAY);
      for (const [tier, y, color, from, count] of [
        ["S", 204, ORANGE, 613, 3],
        ["A", 272, "#b04a10", 820, 4],
      ]) {
        const high = Math.min(66, H - y);
        b.rect(0, y, W, high, LINE);
        b.rect(0, y, 32, high, color === ORANGE ? ORANGE : BROWN);
        b.text(tier, 16, y + 41, WHITE, { size: 22, align: "center" });
        for (let i = 0; i < count; i++) {
          const wide = 41;
          const tall = Math.min(61, high - 3);
          const part = [112 + i * 129.5, from, 122, Math.min(188, 942 - from)];
          const seen = Math.min(tall, Math.round((part[3] / 122) * wide));
          b.picture(lists, part, 36 + i * 44, y + 3, wide, seen, { cut: 1 });
        }
      }
      b.rect(0, 270, W, 2, BLACK);
      done["frames/lists"] = b.finish();
    }
  }

  // ---- Wappi: on white
  {
    const [WHITE, PALE, SOFT, GRAY, INK] = [
      "#fffdf8",
      "#e6e1d8",
      "#c9c3ba",
      "#86808a",
      "#26232e",
    ];
    const [GREEN, MINT, PURPLE, VIOLET, RED] = [
      "#3aa548",
      "#2fd37a",
      "#8e24aa",
      "#b455ff",
      "#e5533d",
    ];
    const [LILAC, SAND, SKY, YELLOW] = [
      "#a48ad6",
      "#cfa862",
      "#4aa8f5",
      "#ffd800",
    ];
    const { calendar, directory } = images;
    const nav = (b, at) => {
      b.rect(0, 288, W, 26, WHITE);
      b.rect(0, 288, W, 1, SOFT);
      ["house", "box", "bell"].forEach((name, i) =>
        b.icon(ICONS[name], 29 + i * 72, 296, i === at ? INK : GRAY),
      );
    };
    const top = (b, title) => {
      b.rect(0, 0, W, 34, WHITE);
      b.rect(0, 34, W, 1, SOFT);
      b.icon(ICONS.back, 12, 13, INK);
      b.text(title, 107, 21, INK, { align: "center" });
    };
    const menu = (title, items) => {
      const used = items.map(([, color]) => color);
      const b = board(W, H, [WHITE, PALE, SOFT, GRAY, INK, ...used]);
      b.rect(0, 0, W, H, PALE);
      top(b, title);
      items.forEach(([icon, color, name, ...lines], i) => {
        const y = 39 + i * 53;
        b.card(4, y, 205, 49, SOFT);
        b.card(4, y, 205, 48, WHITE);
        b.disc(11, y + 11, 13, color);
        const drawing = ICONS[icon];
        const [wide, high] = [drawing[0].length, drawing.length];
        const left = 24 - Math.ceil(wide / 2);
        b.icon(drawing, left, y + 24 - Math.ceil(high / 2), WHITE);
        b.text(name, 44, y + 15, INK);
        lines.forEach((line, n) => b.text(line, 44, y + 29 + n * 13, GRAY));
      });
      nav(b, 1);
      return b.finish();
    };
    done["wappi/warehouse"] = menu("Depo Yönetimi", [
      ["search", GREEN, "Ürün Sorgula", "Ürün barkoduna göre", "sorgulama."],
      [
        "done",
        MINT,
        "İç Talep Karşılama",
        "İç taleplere bağlı",
        "stok işlemleri.",
      ],
      [
        "swap",
        PURPLE,
        "Sevk Talebi Karşılama",
        "Sevk taleplerine bağlı",
        "stok işlemleri.",
      ],
      [
        "check",
        VIOLET,
        "Sevk Talebi Tes. Alma",
        "Sevk edilen ürünleri",
        "teslim alma.",
      ],
      ["archive", RED, "Stok İşlemleri", "Depolar arası"],
    ]);
    done["wappi/requests"] = menu("İnsan Kaynakları", [
      [
        "money",
        MINT,
        "Avans Talepleri",
        "Avans taleplerini",
        "görüntüle, oluştur.",
      ],
      [
        "clock",
        RED,
        "Esnek Çalışma Talep.",
        "Esnek çalışma talebi",
        "görüntüle, oluştur.",
      ],
      [
        "hourglass",
        LILAC,
        "Fazla Mesai Talepleri",
        "Fazla mesai talebi",
        "görüntüle, oluştur.",
      ],
      [
        "card",
        SAND,
        "Harcama Talepleri",
        "Harcama taleplerini",
        "görüntüle, oluştur.",
      ],
      ["calendar", SKY, "İzin Talepleri", "İzin taleplerini"],
    ]);
    {
      const b = board(W, H, [WHITE, PALE, SOFT, GRAY, INK, YELLOW]);
      b.rect(0, 0, W, H, WHITE);
      b.text("Anasayfa", 9, 23, INK);
      b.picture(calendar, [549, 26, 64, 64], 184, 8, 22, 22, { round: true });
      const across = (i) => 27 + i * 26.5;
      ["Paz", "Pts", "Sal", "Çar", "Per", "Cum", "Cts"].forEach((day, i) =>
        b.text(day, Math.round(across(i)), 48, INK, { align: "center" }),
      );
      for (let i = 0; i < 42; i++) {
        // The month begins on the seventh place, after six days of the last.
        const day = i < 6 ? 26 + i : i < 36 ? i - 5 : i - 35;
        const x = Math.round(across(i % 7));
        const y = 71 + Math.floor(i / 7) * 24;
        const today = i === 22;
        if (today) b.disc(x - 9, y - 14, 10, INK);
        const color = today ? WHITE : i < 6 || i > 35 ? SOFT : INK;
        b.text(String(day), x + (today ? 1 : 0), y, color, { align: "center" });
        if (i % 7 === 1) b.rect(x - 1, y + (today ? 2 : 3), 3, 3, YELLOW);
      }
      ["09:11 - 12:11", "10:11 - 12:11"].forEach((hours, i) => {
        const y = 206 + i * 41;
        b.card(16, y, 182, 36, PALE);
        b.rect(16, y, 4, 36, YELLOW);
        b.text("Genel Kullanım Eğitimi", 27, y + 15, INK);
        b.text(hours, 27, y + 29, GRAY);
      });
      nav(b, 0);
      done["wappi/calendar"] = b.finish();
    }
    {
      const b = board(W, H, [WHITE, PALE, SOFT, GRAY, INK]);
      b.rect(0, 0, W, H, PALE);
      top(b, "Kim Kimdir");
      b.card(4, 38, 205, 20, WHITE);
      b.icon(ICONS.search, 11, 43, INK);
      b.text("İsim veya pozisyon ara…", 28, 52, GRAY);
      for (let i = 0; i < 4; i++) {
        const [x, y] = [6 + (i % 2) * 103, 63 + Math.floor(i / 2) * 122];
        b.card(x, y, 98, 117, WHITE, 3);
        b.picture(directory, [22, 206, 285, 229], x, y, 98, 79, {
          cut: 3,
          vivid: 1.1,
        });
        const [role, team] = [
          ["Bölüm Şefi", "Üretim"],
          ["Ar-Ge Uzmanı", "Pazarlama"],
        ][i % 2];
        b.text(role, x + 7, y + 95, INK);
        b.text(team, x + 7, y + 109, GRAY);
      }
      nav(b, 1);
      done["wappi/directory"] = b.finish();
    }
  }

  // ---- The portrait, 4 of the computer's fine pixels to each of these
  {
    const b = board(132, 132, []);
    b.picture(await load(portrait), [124, 72, 552, 552], 0, 0, 132, 132, {
      vivid: 1.25,
    });
    done.portrait = b.finish();
  }
  return done;
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  const shots = {};
  for (const [app, names] of Object.entries(SHOTS))
    for (const name of names)
      shots[name] = await data(`${IMAGES}/${app}/${name}.webp`, "image/webp");
  const font = await data(FONT, "font/woff2");
  const portrait = await data(`${IMAGES}/portrait.jpg`, "image/jpeg");
  const done = await page.evaluate(paint, { shots, portrait, font });
  for (const [name, url] of Object.entries(done)) {
    const file = `${IMAGES}/${name}-pixels.png`;
    const picture = Buffer.from(url.split(",")[1], "base64");
    const { size } = await sharp(picture)
      .png({ palette: true, colours: 16, dither: 0, compressionLevel: 9 })
      .toFile(file);
    console.log(file, `${(size / 1024).toFixed(1)} KB`);
  }
} finally {
  await browser.close();
}
