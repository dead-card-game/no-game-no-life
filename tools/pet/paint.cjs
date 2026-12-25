const { createCanvas, loadImage } = require('@napi-rs/canvas'),
  fs = require('node:fs'),
  path = require('node:path');
const out = path.join(__dirname, 'e20/source');
fs.mkdirSync(out, { recursive: true });
const deck = createCanvas(576, 240),
  hero = createCanvas(216, 288);
let g = deck.getContext('2d'),
  seed = 341;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const dark = '#383938',
  ink = '#43372f',
  cream = '#ffefc0',
  gold = '#edb64f',
  teal = '#35736d',
  red = '#a64835',
  wood = '#995939',
  pale = '#e6ba76',
  shade = '#49332742',
  steel = '#71847f';
function rect(c, x, y, w, h, r = 0) {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function oval(c, x, y, w, h = w) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, 7);
  g.fillStyle = c;
  g.fill();
}
function poly(c, ...a) {
  g.beginPath();
  for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
  g.closePath();
  g.fillStyle = c;
  g.fill();
}
function line(c, w, ...a) {
  g.beginPath();
  for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = c;
  g.stroke();
}
function star(c, x, y, s) {
  poly(
    c,
    x,
    y - s,
    x + s * 0.24,
    y - s * 0.2,
    x + s * 0.77,
    y,
    x + s * 0.24,
    y + s * 0.2,
    x,
    y + s,
    x - s * 0.24,
    y + s * 0.2,
    x - s * 0.77,
    y,
    x - s * 0.24,
    y - s * 0.2,
  );
}
function shine(x, y, r) {
  let f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, '#fff6acdb');
  f.addColorStop(1, '#ffde5700');
  oval(f, x, y, r);
}
function flora(x, y) {
  for (let i of [-1, 0, 1])
    poly(
      i ? '#758451' : '#9eab5c',
      x,
      y,
      x + i * 9 - 2,
      y - 6,
      x + i * 10,
      y - 9 + 3 * i,
      x + i * 6 + 2,
      y - 6,
    );
}
function slab(x, y, w, h, c) {
  rect('#8b806f', x, y, w, h, 3);
  rect(c, x, y, w, h - 2, 3);
  line('#ffffff52', 1, x + 3, y + 1, x + w - 5, y + 1);
}
function flatBook(x, y, w, topH, thick, cover, hi, spine, tilt = 0) {
  g.save();
  g.translate(x + w / 2, y + (topH + thick) / 2);
  if (tilt) g.rotate(tilt);
  g.translate(-w / 2, -(topH + thick) / 2);

  // Outer ink silhouette
  rect(ink, -1.5, -1.5, w + 3, topH + thick + 3, 3);

  // Front thickness: cream pages + bottom cover lip
  rect(spine, 0, topH - 1, w, thick + 1, 2);
  rect(cream, 4, topH, w - 5.5, thick - 1.5, 1);
  // Subtle page lines
  line('#cfa972', 0.9, 5, topH + thick * 0.48, w - 2.5, topH + thick * 0.48);

  // Top cover face (clearly visible in 3/4 top-down view)
  rect(cover, 0, 0, w, topH, 2.5);
  // Left spine band & subtle crease
  rect(spine, 0, 0, 4.5, topH, 2);
  line('#ffffff40', 1, 5.5, 1.5, w - 2.5, 1.5);
  // Top-surface highlight bevel
  rect(hi, 5.5, 2, w - 8, topH - 4.5, 1.5);
  // Small gold emblem/line on the top cover
  rect(gold, w * 0.54 - 3, topH * 0.5 - 1.2, 6, 2.4, 1);
  // Crisp edge separating top face from page thickness
  line(ink, 1.3, 0.5, topH, w - 0.5, topH);

  g.restore();
}
function key() {
  oval(ink, 20, 21, 6.8);
  oval(gold, 20, 21, 5.2);
  oval(wood, 20, 21, 2.7);
  line(ink, 5.5, 23.9, 24.9, 32.6, 33.6);
  line(gold, 2.9, 22.8, 23.8, 32.6, 33.6);
  line(gold, 2.3, 28.6, 29.6, 31.5, 26.7, 33.8, 29, 31.5, 31.3);
  star(cream, 17.5, 18, 3.3);
}
function doll(d, p, guard = false) {
  g.save();
  if (d === 2) {
    g.translate(48, 0);
    g.scale(-1, 1);
  }
  const side = d === 1 || d === 2,
    back = d === 3,
    shift = side ? 5 : 0;
  for (let i of [-1, 1]) {
    let x = 24 + i * (side ? (p === 1 ? 2 : 7) : 6),
      y = 40 + (p - 1) * i * 2;
    rect(ink, x - 5, y - 4, 10, 9, 4);
    rect('#85513a', x - 4, y - 3, 8, 5, 2);
  }
  g.translate(0, p === 1 ? 0 : -1);
  poly(ink, 8, 39, 14, 18, 33, 18, 40, 39, 25, 42);
  poly(guard ? steel : teal, 10, 38, 15, 18, 33, 21, 38, 37, 25, 40);
  poly(guard ? '#546566' : '#234f50', 22, 35, 30, 21, 38, 37, 24, 40);
  oval(ink, 24, 18, 17, 15);
  oval(guard ? steel : '#c65430', 24, 17, 16, 14);
  if (!guard) {
    poly('#cf602e', 10, 12, 24, 1, 37, 6, 43, 18, 30, 15);
    poly('#ee8840', 9, 14, 18, 4, 30, 3, 17, 9);
    oval(gold, 39, 13, 4);
  } else {
    poly(red, 19, 7, 23, 0, 34, 1, 38, 7, 28, 5, 25, 12);
    rect('#acb8a3', 9, 13, 30, 4, 2);
  }
  if (!back) {
    if (side && !guard) {
      // Narrower side-profile face opening so the hood wraps wider over the side of the head
      oval('#382e2b', 16.5, 21.5, 8.5, 8.2);
      oval('#ffdc9a', 16, 22.5, 6.8, 6.4);
      poly(
        '#683c29',
        9.2,
        20.5,
        11.2,
        15.5,
        21.8,
        15.5,
        23.5,
        21.5,
        19.6,
        18.2,
        16.5,
        20.4,
        13.2,
        18.2,
      );
      oval(ink, 13.2, 22.4, 1.5, 2.5);
      rect('#ffbd49', 11, 28, 26, 5, 2);
      oval(ink, 17.5, 33, 4);
      oval(gold, 17.5, 32, 3);
      oval(cream, 16.5, 31, 1);
    } else {
      oval('#382e2b', 24 - shift, 21, 12, 9);
      if (!guard) {
        oval('#ffdc9a', 24 - shift, 22, 10, 7);
        poly(
          '#683c29',
          13 - shift,
          20,
          16 - shift,
          14,
          32 - shift,
          14,
          34 - shift,
          20,
          27 - shift,
          16,
          23 - shift,
          19,
          21 - shift,
          17,
        );
      }
      for (let i of [-1, 1])
        if (!side || i < 0)
          oval(guard ? gold : ink, 24 - shift + i * 5, 22, 1.6, 2.6);
      rect(guard ? red : '#ffbd49', 11, 28, 26, 5, 2);
      oval(ink, 24 - shift, 33, 4);
      oval(gold, 24 - shift, 32, 3);
      oval(cream, 23 - shift, 31, 1);
    }
  } else {
    rect(ink, 15, 28, 18, 12, 3);
    rect(wood, 16, 28, 16, 9, 3);
    rect(gold, 23, 32, 3, 4);
  }
  if (side) {
    rect(ink, 29, 25, 10, 13, 3);
    rect(wood, 30, 25, 8, 10, 3);
  }
  g.restore();
}
for (let t = 0; t < 60; t++) {
  g.save();
  g.translate((t % 12) * 48, Math.floor(t / 12) * 48);
  g.beginPath();
  g.rect(0, 0, 48, 48);
  g.clip();
  if (t < 8) {
    let c = [
      '#bdba9e',
      '#c4bda4',
      '#bbb79d',
      '#c3bba0',
      '#e1c897',
      '#dec295',
      '#e5ca9f',
      '#dcc299',
    ][t];
    rect(t < 4 ? '#a19d87' : '#c5aa82', 0, 0, 48, 48);
    rect(c, 0.4, 0.4, 47.6, 47.6, 3);
    line('#ffefcf62', 1, 3, 1, 41, 1);
    for (let i = 0; i < 5; i++)
      oval(
        i % 2 ? '#7254371c' : '#fff4ce49',
        rand() * 46,
        rand() * 46,
        rand() * 2 + 0.4,
        0.9,
      );
    if (t % 4 === 2) poly('#66584840', 0, 11, 9, 4, 6, 0, 8, 6, 0, 14);
  } else if (t < 12) {
    rect('#498886', 0, 0, 48, 48);
    poly('#519490', 0, 9, 19, 6, 48, 9, 48, 28, 22, 32, 0, 28);
    for (let i = 0; i < 3; i++) {
      let x = rand() * 30,
        y = i * 14 + rand() * 9;
      line(i ? '#8cc2ad' : '#366e71', 1.4, x, y, x + 8, y + 1, x + 14, y - 1);
    }
  } else if (t < 16) {
    rect('#464c42', 0, 0, 48, 48);
    rect('#625f50', 0, 12, 47, 31, 1);
    slab(1, 19, 46, 13, '#8a8571');
    slab(-11, 33, 34, 10, '#716e60');
    slab(24, 33, 35, 10, '#787563');
    rect('#575849', 0, 0, 48, 21);
    slab(0, 0, 48, 18, t % 2 ? '#aaa589' : '#b2ac91');
    poly('#d1c7a6', 2, 1, 43, 1, 37, 4, 9, 4, 2, 12);
    if (t === 13 || t === 15) {
      oval('#758162', 9, 15, 10, 3);
      flora(10, 16);
      line('#697858', 2, 5, 15, 6, 26, 10, 22);
    }
    if (t === 14) line('#7c7762', 1.5, 32, 1, 26, 7, 32, 10, 30, 17);
  } else {
    switch (t) {
      case 16: {
        // Seamless vertical rustic wooden communal bunk (connects cleanly into 5-tile & 3-tile bunks)
        // Subtle floor drop shadow along the exposed right edge
        rect('#2f251d42', 43, 0, 5, 48);
        // Continuous wooden platform frame (runs full height y = 0..48 with no top/bottom dividers)
        rect(ink, 0, 0, 44, 48);
        rect('#7c5538', 2, 0, 40, 48);
        // Individual rustic wooden planks running horizontally across the bunk
        for (let py = 0; py < 48; py += 8) {
          rect(py % 16 === 0 ? '#a47a52' : '#966d48', 2, py, 39, 7);
          line('#68462c', 1, 2, py + 7.5, 41, py + 7.5);
        }
        // Exposed front/right wooden rail edge & nail dots
        rect('#6b482e', 40, 0, 3, 48);
        line('#c69c6d66', 1, 3, 0, 3, 48);
        for (const ny of [4, 20, 36]) oval('#4a3527', 38.5, ny, 1);

        // Simple rustic linen pillow (against left wall; mirrors to right wall when flipped)
        rect(ink, 5, 8, 11, 32, 3);
        rect('#cfc3a3', 6.5, 9.5, 8, 29, 2);
        rect('#e0d6b8', 7, 10, 4.5, 27, 1.5);
        line('#a79a7c', 1, 9, 17, 13, 17);
        line('#a79a7c', 1, 9, 31, 13, 31);

        // Simple coarse-cloth mattress & folded rough blanket (clearly separated per sleeper)
        rect(ink, 14, 5, 26, 38, 3);
        // Folded top linen sheet edge near pillow
        rect('#d7ccb0', 15.5, 6.5, 5, 35, 1.5);
        // Coarse faded slate-olive rough blanket
        rect('#748379', 19.5, 6.5, 19, 35, 2);
        rect('#86968b', 20.5, 7.5, 15, 33, 1.5);
        // Simple woven blanket creases & hem stitch
        line('#56635b', 1.1, 22, 16, 36, 15);
        line('#56635b', 1.1, 22, 26, 37, 27);
        line('#56635b', 1.1, 23, 35, 35, 34);
        line('#9ead9f88', 1, 20, 7.5, 20, 40.5);
        break;
      }
      case 17:
      case 19:
        // Soft floor contact shadow
        oval('#4933273d', 24, 37, 19, 8);
        // Bottom large teal tome (top cover + cream page edge visible)
        flatBook(7, 23, 28, 12, 6, teal, '#478d86', '#25524f', -0.05);
        // Middle crimson book offset slightly right
        flatBook(12, 16, 26, 11, 5.5, red, '#c45d46', '#7a3123', 0.06);
        // Top warm leather-bound book showing full top cover
        flatBook(9, 9, 25, 11, 5, wood, '#b9754c', '#6e3d24', -0.04);
        if (t === 17) {
          // Interactive variant: parchment note resting on top of the book stack
          g.save();
          g.translate(22, 13.5);
          g.rotate(0.11);
          // Subtle paper drop shadow
          rect('#38261a55', -8, -4.2, 17, 10.5, 1.5);
          // Parchment sheet with dark ink outline
          rect(ink, -8.8, -5.2, 17.6, 10.8, 1.8);
          rect('#f7ecc9', -7.6, -4.1, 15.2, 8.6, 1.2);
          // Curled corner highlight & faint script lines
          poly('#fff8e1', 3.5, -4.1, 7.6, -4.1, 7.6, -0.5);
          line('#8b6b47', 1, -5.2, -1.6, 3.2, -1.6);
          line('#8b6b47', 1, -5.2, 0.8, 4.8, 0.8);
          line('#8b6b47', 1, -5.2, 3.0, 1.2, 3.0);
          // Tiny crimson wax seal dot on corner
          oval('#b84532', 5.1, 2.4, 1.4);
          g.restore();
        }
        break;
      case 18:
      case 22:
        rect(ink, 9, 12, 30, 29, 6);
        rect(wood, 11, 12, 26, 26, 4);
        for (let x of [13, 21, 28]) rect('#c7864d', x, 14, 4, 23);
        for (let y of [19, 31]) rect(dark, 9, y, 30, 4);
        oval(ink, 24, 12, 15, 6);
        oval(t === 18 ? teal : pale, 24, 12, 12, 4);
        break;
      case 20: {
        // Guardroom wooden desk with spread-out paperwork/files (3/4 top-down)
        rect('#2f241c44', 3, 41, 42, 5, 2);
        // Desk legs peeking underneath
        for (const lx of [5, 38]) {
          rect(ink, lx, 33, 5, 11, 1);
          rect('#6e4228', lx + 1, 34, 3, 9);
        }
        // Front apron / drawers panel
        rect(ink, 2, 27, 44, 13, 2);
        rect('#7d4b2d', 4, 28, 40, 10, 1);
        // Two drawer faces with brass pulls
        for (const dx of [6, 25]) {
          rect('#683d24', dx, 30, 17, 6, 1);
          rect(gold, dx + 7, 32.5, 3, 1.5);
        }
        // 3/4 top-down desk surface (y = 5..28)
        rect(ink, 1, 4, 46, 25, 3);
        rect('#b87f4b', 3, 6, 42, 21, 2);
        rect('#c9925c', 4, 7, 40, 18, 1.5);
        line('#e4ba8288', 1, 5, 7.5, 43, 7.5);
        // Scattered files & parchment papers on desk
        // Folder on left
        rect(ink, 6, 9, 13, 14, 1.5);
        rect('#5d756f', 7, 10, 11, 12, 1);
        rect('#f5ebd0', 9, 11.5, 8, 9.5, 0.8);
        line('#8b6b47', 1, 10.5, 14, 15.5, 14);
        line('#8b6b47', 1, 10.5, 16.5, 15, 16.5);
        line('#8b6b47', 1, 10.5, 19, 14, 19);
        // Angled loose sheet in center-right
        g.save();
        g.translate(29, 17);
        g.rotate(-0.14);
        rect(ink, -7, -6, 14, 12, 1.2);
        rect('#fbf2d8', -6, -5, 12, 10, 0.8);
        line('#7d6142', 1, -4, -2.5, 4, -2.5);
        line('#7d6142', 1, -4, 0, 4.5, 0);
        line('#7d6142', 1, -4, 2.5, 2, 2.5);
        g.restore();
        // Tiny inkpot & quill on far right
        oval(ink, 39, 11, 3.2, 2.6);
        oval('#2d4347', 39, 10.5, 2, 1.6);
        line('#f7ecc9', 1.4, 39.5, 9.5, 42.5, 5.5);
        break;
      }
      case 21:
        rect(ink, 6, 10, 36, 30, 4);
        rect(wood, 8, 12, 32, 25);
        rect(pale, 8, 11, 32, 6);
        line(pale, 3, 10, 34, 37, 17);
        break;
      case 23: {
        // Wooden guardroom desk chair (facing north toward the desk, 3/4 top-down)
        oval('#2f241c3d', 24, 38, 13, 5);
        // Rear & front legs
        for (const lx of [14, 30]) {
          rect(ink, lx, 28, 4.5, 12, 1);
          rect('#6e4228', lx + 1, 29, 2.5, 10);
        }
        // Seat cushion (visible top surface)
        rect(ink, 11, 13, 26, 17, 3);
        rect('#b07846', 13, 15, 22, 13, 2);
        rect('#c78f5a', 14, 16, 20, 10, 1.5);
        // Backrest rising on the south side (closest to viewer, facing north)
        rect(ink, 11, 23, 26, 11, 2.5);
        rect('#8c5332', 13, 25, 22, 7.5, 1.5);
        rect('#c9925c', 13, 24.5, 22, 2.5, 1);
        line('#e4ba8288', 1, 14, 25.2, 34, 25.2);
        break;
      }
      case 24: {
        // Retro storybook mini-fridge / icebox (3/4 top-down with visible top face & dual doors)
        rect('#2a252044', 6, 42, 36, 5, 2);
        // Outer silhouette
        rect(ink, 7, 2, 34, 43, 4);
        // Top surface (pale warm-ivory/mint metal top)
        rect('#dce6df', 9, 4, 30, 10, 2.5);
        rect('#eef5f0', 10, 5, 28, 6.5, 1.8);
        line('#ffffffaa', 1, 11, 5.5, 37, 5.5);
        // Front edge dividing top from door front
        line(ink, 1.5, 8, 14, 40, 14);
        // Upper freezer door (y = 14..24)
        rect('#c4d3ca', 9, 14.8, 30, 9.2, 1.2);
        rect('#d8e5dd', 10, 15.5, 26, 7.5, 1);
        // Door seam
        line(ink, 1.5, 8, 24.5, 40, 24.5);
        // Lower main fridge door (y = 25..41)
        rect('#b8c9bf', 9, 25.2, 30, 16, 1.5);
        rect('#cedcd3', 10, 26, 26, 14, 1);
        // Vertical chrome handles on the right side
        for (const [hy, hh] of [
          [17, 5],
          [28, 9],
        ]) {
          rect(ink, 33, hy, 3.5, hh, 1.2);
          rect('#eef4f0', 33.8, hy + 0.6, 1.8, hh - 1.2, 0.8);
        }
        // Interactive sticky note held by a tiny red magnet on the fridge door
        g.save();
        g.translate(18.5, 31.5);
        g.rotate(-0.08);
        rect('#38443d55', -5, -4, 10.5, 9.5, 1);
        rect(ink, -5.5, -4.8, 11, 10, 1.2);
        rect('#fff0a8', -4.5, -3.8, 9, 8, 0.8);
        line('#8b6b47', 0.9, -2.8, -1.2, 2.8, -1.2);
        line('#8b6b47', 0.9, -2.8, 1.2, 2.2, 1.2);
        oval('#c94a38', 0, -3.5, 1.3);
        g.restore();
        // Bottom dark base grille
        rect('#56615c', 9, 41, 30, 2.5);
        break;
      }
      case 26:
        if (t !== 24) {
          rect(ink, 20, 14, 8, 29, 3);
          rect(wood, 22, 20, 3, 19);
          rect(dark, 14, 17, 20, 7, 2);
          rect(gold, 16, 19, 16, 2);
        }
        for (let x of t === 24 ? [11, 23, 35] : [24]) {
          let y = t === 24 ? (x === 23 ? 24 : 30) : 16;
          if (t === 24) rect(cream, x - 4, y, 8, 11, 2);
          shine(x, y - 6, 19);
          poly(
            '#f78c31',
            x - 7,
            y,
            x - 7,
            y - 7,
            x - 2,
            y - 12,
            x,
            y - 16,
            x + 6,
            y - 6,
            x + 5,
            y,
          );
          oval('#fff5ab', x, y - 4, 4, 6);
        }
        break;
      case 25:
        poly(ink, 9, 2, 39, 2, 39, 45, 24, 37, 9, 45);
        poly(red, 11, 3, 37, 3, 37, 42, 24, 34, 11, 42);
        star(gold, 24, 20, 12);
        rect(pale, 5, 2, 38, 4);
        break;
      case 27:
        // Waterlogged sewer trash / washed-down driftwood & debris pile
        oval('#172e2c88', 24, 28, 22, 15);
        for (let [x, y, c] of [
          [11, 24, '#567347'],
          [35, 29, '#6b8752'],
          [23, 17, '#5c784b'],
          [18, 34, '#79945b'],
        ])
          oval(c, x, y, 8, 5);
        // Tangled broken planks & barrel staves
        poly(ink, 2, 27, 43, 15, 45, 21, 4, 33);
        poly('#9e623e', 3, 28, 42, 16, 44, 20, 5, 32);
        poly(ink, 5, 16, 45, 29, 43, 35, 3, 22);
        poly('#b87c4f', 6, 17, 44, 30, 42, 34, 4, 21);
        // Broken terracotta pot shard, pale rag & bent iron hoop
        poly(ink, 13, 27, 25, 22, 28, 33, 15, 37);
        poly('#c46243', 15, 28, 24, 24, 26, 32, 16, 35);
        poly('#e5d5ad', 28, 17, 38, 19, 35, 27, 27, 24);
        line(dark, 3, 9, 33, 18, 29, 27, 36);
        line(steel, 1.4, 10, 33, 18, 29, 26, 35);
        // Cross plank on top
        poly(ink, 16, 11, 33, 36, 28, 39, 11, 14);
        poly('#875031', 16, 12, 32, 36, 28, 38, 12, 14);
        break;
      case 28:
      case 33:
      case 36: {
        // 36: full bookshelf | 28: bookshelf with tucked parchment note | 33: bookshelf missing 2 books
        rect('#2a1d1544', 1, 44, 46, 4, 2);
        rect(ink, 0, 1, 48, 46, 3);

        // 1. Visible 3/4 top-down wooden top surface (y = 2..12)
        rect('#c7915b', 2, 2, 44, 10, 2);
        rect('#ddb07a', 3, 3, 42, 6, 1.5);
        line('#f3d5a5', 1.1, 4, 3.5, 44, 3.5);
        line('#9f683a55', 1, 5, 7, 28, 7);
        line('#9f683a44', 1, 18, 9.5, 42, 9.5);
        rect('#8c5332', 2, 11, 44, 3);
        line(ink, 1.4, 1, 11.2, 47, 11.2);
        line(ink, 1.4, 1, 14.2, 47, 14.2);

        // 2. Front cabinet body & vertical side stiles
        rect(wood, 2, 14, 44, 31);
        rect('#35241c', 5, 15, 38, 28);
        rect('#b87c4b', 2, 14, 3, 31);
        rect('#7d462b', 43, 14, 3, 31);

        // 3. Two well-spaced shelves with books & visible shelf top ledges
        const palette = [teal, red, pale, '#7e8a4e', '#c96b41', '#4d7a84'];
        const heights = [
          [10, 9, 8, 8, 9, 10, 9],
          [8, 9, 10, 9, 10, 10, 8],
        ];
        for (let row = 0; row < 2; row++) {
          const shelfY = row === 0 ? 27 : 40;
          rect('#22161199', 5, shelfY - 12, 38, 3);
          let bx = 6;
          for (let a = 0; a < 7; a++) {
            const bw = a === 3 ? 6 : 5;
            const bh = heights[row][a];
            // Tile 33: omit 2 books (top-row slot 4 and bottom-row slot 2)
            const isMissing =
              t === 33 && ((row === 0 && a === 4) || (row === 1 && a === 2));
            if (!isMissing) {
              const col = palette[(row * 5 + a) % palette.length];
              const by = shelfY - bh;
              // Slight lean into the adjacent gap on tile 33
              const lean =
                t === 33 && row === 0 && a === 3
                  ? 0.14
                  : t === 33 && row === 1 && a === 3
                    ? -0.14
                    : 0;
              g.save();
              if (lean) {
                g.translate(bx + bw / 2, shelfY);
                g.rotate(lean);
                g.translate(-(bx + bw / 2), -shelfY);
              }
              rect(ink, bx, by - 1, bw, bh + 1, 1);
              rect(col, bx + 0.6, by, bw - 1.2, bh);
              rect(cream, bx + 0.8, by, bw - 1.6, 1.5);
              rect(gold, bx + 0.8, by + bh * 0.52, bw - 1.6, 1.2);
              g.restore();
            }
            bx += bw + 0.3;
          }
          // Shelf board: narrow bright top ledge + darker front edge
          rect('#c8925c', 4, shelfY, 40, 1.8);
          rect('#885030', 4, shelfY + 1.8, 40, 2.2);
          line(ink, 1.1, 4, shelfY + 4, 44, shelfY + 4);
        }

        // Tile 28: clearly visible parchment paper tucked between books & overhanging shelf edge
        if (t === 28) {
          g.save();
          // Shadow cast by overhanging paper onto shelf front
          poly('#24181166', 22.5, 22, 31.5, 21, 33.5, 31.5, 24.5, 32.5);
          // Cream parchment slip tucked between upper books and hanging slightly down
          poly(ink, 21.5, 20.5, 30.8, 19.5, 32.6, 30.8, 23.2, 31.8);
          poly('#f7ecc9', 22.6, 21.5, 29.8, 20.7, 31.4, 29.6, 24.2, 30.5);
          line('#8b6b47', 0.9, 24.5, 24.2, 29.5, 23.7);
          line('#8b6b47', 0.9, 25.0, 26.8, 29.8, 26.3);
          g.restore();
        }

        // Bottom plinth / baseboard shadow
        rect('#6b3c24', 2, 43.5, 44, 2.5);
        break;
      }
      case 29: {
        // Emerald-jade framed iron-bar Green Door
        for (let x of [0, 41]) {
          rect(ink, x, 0, 7, 48, 2);
          rect('#235347', x + 1, 1, 5, 46, 1);
          rect('#3d8572', x + 2, 2, 2, 44);
          for (let y of [0, 43]) {
            rect(ink, x, y, 7, 5, 1);
            rect('#9ecbb9', x + 1, y + 1, 5, 3);
          }
        }
        rect(ink, 6, 0, 36, 5);
        rect('#2f6e5e', 7, 1, 34, 3);
        rect(ink, 6, 44, 36, 4);
        rect('#8abaa7', 7, 45, 34, 2);
        for (let x of [9, 17, 25, 33]) {
          rect(dark, x, 4, 5, 40);
          rect('#6c8f86', x + 1, 5, 2, 38);
        }
        for (let y of [5, 36]) {
          rect(dark, 8, y, 31, 6);
          rect('#789e93', 9, y + 1, 29, 2);
        }
        for (let y of [10, 30]) {
          rect(ink, 6, y + 1, 9, 5, 1);
          rect(dark, 7, y + 2, 7, 3);
          oval('#8fe0c0', 12.5, y + 3.5, 1.2);
          rect(ink, 5, y - 1, 5, 9, 2);
          rect('#5ec29e', 6, y, 3, 7, 1);
        }
        rect(ink, 33, 21, 9, 5, 1);
        rect('#45b08c', 34, 22, 7, 3);
        rect(ink, 15, 13, 18, 20, 4);
        rect('#359c7a', 17, 14, 14, 17, 3);
        rect('#62ccaa', 18, 15, 12, 3, 1);
        oval(dark, 24, 20, 2.8);
        rect(dark, 22.2, 21, 3.6, 6.5);
        break;
      }
      case 30:
      case 47:
        oval('#827764', 24, 27, 20, 16);
        oval('#273c38', 24, 26, 19, 15);
        if (t === 47) {
          g.translate(-11, 8);
          g.rotate(-0.34);
        }
        oval(dark, 24, 25, 19, 15);
        oval('#9b987f', 24, 24, 18, 14);
        oval('#243a39', 24, 24, 15, 11);
        for (let x = 14; x <= 34; x += 5) rect(steel, x, 13, 2, 22);
        break;
      case 31:
        oval(ink, 19.9, 20.9, 6.8);
        oval('#379e7c', 19.9, 20.9, 5.2);
        oval('#1f4f42', 19.9, 20.9, 2.7);
        line(ink, 5.5, 23.9, 24.9, 32.6, 33.6);
        line(ink, 4.9, 28.6, 29.6, 31.5, 26.7, 33.8, 29, 31.5, 31.3);
        line('#45b590', 2.9, 22.8, 23.8, 32.6, 33.6);
        line('#57c9a3', 2.3, 28.6, 29.6, 31.5, 26.7, 33.8, 29, 31.5, 31.3);
        star('#c8ffe8', 17.5, 18, 3.3);
        break;
      case 32:
        // Recessed arched barred window set into the front face of a stone wall (y = 19..45),
        // keeping the wall's top coping (y = 0..18) intact.
        rect('#575849', 10, 19, 28, 25, [13, 13, 2, 2]);
        rect(dark, 12, 21, 24, 22, [11, 11, 1, 1]);
        rect('#7cb9b1', 14, 23, 20, 18, [9, 9, 0, 0]);
        rect('#b6d7ba', 14, 32, 20, 9);
        poly('#d9f0df55', 16, 24, 22, 24, 17, 40, 14, 40);
        for (let x of [19, 26]) rect(dark, x, 22, 3, 20);
        rect(dark, 13, 31, 22, 3);
        slab(9, 40, 30, 5, '#c7be9e');
        break;
      case 34: {
        // Comfortable guard duty single bed (neat wooden frame + warm red/gold quilted blanket)
        rect('#2f241c44', 3, 39, 42, 5, 2);
        rect(ink, 2, 7, 44, 34, 4);
        rect(wood, 4, 8, 40, 30, 2.5);
        // Headboard & footboard posts
        for (const px of [2, 41]) {
          rect(ink, px, 4, 5, 38, 2);
          rect('#b07546', px + 1, 5, 3, 36, 1);
        }
        // Soft cream mattress & plump pillow on left (flips cleanly to right wall)
        rect('#f0e5c6', 7, 10, 34, 25, 2.5);
        rect(ink, 7.5, 11.5, 11, 22, 3);
        rect(cream, 8.8, 12.8, 8.4, 19.4, 2);
        rect('#fff8e2', 9.2, 13.5, 4.5, 17, 1.5);
        // Warm terracotta-red guard blanket with gold trim
        rect(ink, 17.5, 10, 23.5, 26, 2.5);
        rect('#b34b36', 18.8, 11.2, 21, 23.6, 2);
        rect('#cf6544', 19.5, 12, 18.5, 15, 1.5);
        rect(gold, 21, 11.2, 2.8, 23.6);
        break;
      }
      case 35: {
        // Transparent carved-stone 'cell' emblem inlaid onto the stone cell floor
        const sx = (v) => 8 + (v / 36) * 32;
        const sy = (v) => 8 + (v / 36) * 32;
        const drawCellEmblem = (ox, oy, strokeCol, fillCol, lw) => {
          g.save();
          g.translate(ox, oy);
          g.lineWidth = lw;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.strokeStyle = strokeCol;

          // Arch room silhouette (M6 30 V14 A12 10 0 0 1 30 14 V30 Z)
          g.beginPath();
          g.moveTo(sx(6), sy(30));
          g.lineTo(sx(6), sy(14));
          g.ellipse(sx(18), sy(14), (12 / 36) * 32, (10 / 36) * 32, 0, Math.PI, 0, false);
          g.lineTo(sx(30), sy(30));
          g.closePath();
          if (fillCol) {
            g.fillStyle = fillCol;
            g.fill();
          }
          g.stroke();

          // Three vertical iron bars & horizontal crossbar
          for (const [x1, y1, x2, y2] of [
            [13, 9, 13, 30],
            [18, 7, 18, 30],
            [23, 9, 23, 30],
            [6, 19, 30, 19],
          ]) {
            g.beginPath();
            g.moveTo(sx(x1), sy(y1));
            g.lineTo(sx(x2), sy(y2));
            g.stroke();
          }
          g.restore();
        };

        // Subtle pale stone highlight shifted down 1px (carved recessed look)
        drawCellEmblem(0, 1.1, '#ebe4cd99', null, 2.4);
        // Main weathered dark-stone / iron-slate inlaid emblem
        drawCellEmblem(0, 0, '#5c5548', '#6e655628', 2.2);
        break;
      }
      case 37:
      case 38:
      case 39:
      case 40: {
        // Transparent overlay embroidered onto the underlying tile-54 carpet,
        // keeping the top/bottom gold border lines & triangular trim seamless.
        // Scale 36x36 OntoGlyph('study') into the safe center box (x=9..39, y=9..39).
        const sx = (v) => 9 + (v / 36) * 30;
        const sy = (v) => 9 + (v / 36) * 30;

        // Subtle dark-teal woven recess shadow beneath the gold embroidery
        const drawStudyEmblem = (ox, oy, strokeCol, bookFill, archFill, dotFill, lw) => {
          g.save();
          g.translate(ox, oy);
          g.lineWidth = lw;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.strokeStyle = strokeCol;

          // Arch body (M6 30 V14 A12 10 0 0 1 30 14 V30)
          g.beginPath();
          g.moveTo(sx(6), sy(30));
          g.lineTo(sx(6), sy(14));
          g.ellipse(sx(18), sy(14), (12 / 36) * 30, (10 / 36) * 30, 0, Math.PI, 0, false);
          g.lineTo(sx(30), sy(30));
          if (archFill) {
            g.fillStyle = archFill;
            g.fill();
          }
          g.stroke();

          // Base line (x1=4 y1=30 -> x2=32 y2=30)
          g.beginPath();
          g.moveTo(sx(4), sy(30));
          g.lineTo(sx(32), sy(30));
          g.stroke();

          // Open book (M10 25 Q14 23 18 25.5 Q22 23 26 25 V17 Q22 15 18 17.5 Q14 15 10 17 Z)
          g.beginPath();
          g.moveTo(sx(10), sy(25));
          g.quadraticCurveTo(sx(14), sy(23), sx(18), sy(25.5));
          g.quadraticCurveTo(sx(22), sy(23), sx(26), sy(25));
          g.lineTo(sx(26), sy(17));
          g.quadraticCurveTo(sx(22), sy(15), sx(18), sy(17.5));
          g.quadraticCurveTo(sx(14), sy(15), sx(10), sy(17));
          g.closePath();
          if (bookFill) {
            g.fillStyle = bookFill;
            g.fill();
          }
          g.stroke();

          // Book spine center crease
          g.beginPath();
          g.moveTo(sx(18), sy(17.5));
          g.lineTo(sx(18), sy(25.5));
          g.stroke();

          // Enlightenment spark dot (cx=18 cy=10.5 r=2.1)
          g.beginPath();
          g.arc(sx(18), sy(10.5), (2.2 / 36) * 30, 0, Math.PI * 2);
          if (dotFill) {
            g.fillStyle = dotFill;
            g.fill();
          }
          g.stroke();

          g.restore();
        };

        // 1. Subtle woven shadow offset down by 1px so emblem sits embedded in the rug
        drawStudyEmblem(0, 1.1, '#1d4440a8', null, null, null, 2.8);
        // 2. Main gold embroidery matching the carpet's gold/pale border trim
        drawStudyEmblem(
          0,
          0,
          gold,
          '#f2d69952',
          '#edb64f24',
          cream,
          2.2,
        );
        // 3. Soft warm-cream highlight pass on top
        drawStudyEmblem(0, -0.35, '#ffefc090', null, null, null, 1.0);
        break;
      }
      case 41:
        rect(ink, 2, 10, 44, 32, 3);
        rect(wood, 3, 11, 42, 25, 2);
        for (let x of [6, 25]) {
          rect('#c7a369', x, 11, 17, 21, 2);
          rect(cream, x, 9, 17, 20, 2);
        }
        star(red, 15, 18, 6);
        rect(red, 28, 22, 3, 13);
        break;
      case 42:
      case 43:
        rect(ink, 10, 4, 28, 40, 5);
        rect(cream, 12, 5, 24, 36, 4);
        rect(t === 42 ? red : teal, 14, 7, 20, 32, 3);
        star(gold, 24, 23, 12);
        star(cream, 24, 23, 6);
        break;
      case 44:
      case 45: {
        // Left & right vertical door-frame posts (jambs)
        for (let x of [0, 41]) {
          rect(ink, x, 0, 7, 48, 2);
          rect('#7d5238', x + 1, 1, 5, 46, 1);
          rect('#a6724e', x + 2, 2, 2, 44);
          // Top & bottom post caps
          for (let y of [0, 43]) {
            rect(ink, x, y, 7, 5, 1);
            rect('#cbb994', x + 1, y + 1, 5, 3);
          }
        }
        // Top lintel bar & bottom threshold bar framing the gate opening
        rect(ink, 6, 0, 36, 5);
        rect('#8f6042', 7, 1, 34, 3);
        rect(ink, 6, 44, 36, 4);
        rect('#b8ab8b', 7, 45, 34, 2);

        // Inner see-through iron-bar gate leaf (leaving 1.5px door gap on right)
        for (let x of [9, 17, 25, 33]) {
          rect(dark, x, 4, 5, 40);
          rect(steel, x + 1, 5, 2, 38);
        }
        // Gate leaf top & bottom iron cross-rails
        for (let y of [5, 36]) {
          rect(dark, 8, y, 31, 6);
          rect('#849289', 9, y + 1, 29, 2);
        }

        // Two prominent hinges on the left frame post
        for (let y of [10, 30]) {
          // Hinge strap onto gate
          rect(ink, 6, y + 1, 9, 5, 1);
          rect(dark, 7, y + 2, 7, 3);
          oval(pale, 12.5, y + 3.5, 1.2);
          // Brass hinge barrel pin on the left post seam
          rect(ink, 5, y - 1, 5, 9, 2);
          rect(pale, 6, y, 3, 7, 1);
        }

        // Right latch bolt into right doorpost
        rect(ink, 33, 21, t === 45 ? 9 : 6, 5, 1);
        rect(t === 45 ? gold : steel, 34, 22, t === 45 ? 7 : 4, 3);

        // Original iron-gate lock box in the center (silver on 44, gold on 45)
        rect(ink, 15, 13, 18, 20, 4);
        rect(t === 45 ? gold : '#bec6b6', 17, 14, 14, 17, 3);
        oval(dark, 24, 20, 2.8);
        rect(dark, 22.2, 21, 3.6, 6.5);
        break;
      }
      case 46:
        for (let x = 3; x < 48; x += 10) {
          rect(dark, x, 0, 6, 48);
          rect(steel, x + 1, 1, 2, 45);
        }
        for (let y of [3, 34]) {
          rect(dark, 0, y, 48, 7);
          rect('#849289', 0, y, 48, 2);
          for (let x of [6, 36]) oval(pale, x, y + 3, 1.5);
        }
        break;
      case 48:
      case 49:
        for (let x of [9, 34]) rect(wood, x, 0, 6, 48);
        for (let y = 3; y < 48; y += 10) {
          rect(ink, 9, y, 31, 7);
          rect(pale, 9, y, 31, 4);
        }
        break;
      case 50:
        line('#474536', 3, 15, 0, 26, 14, 17, 25, 27, 31, 19, 47);
        line('#747058', 1, 17, 25, 5, 19);
        break;
      case 51: {
        // Retro microwave resting on a small wooden counter, with an interactive sticky note
        rect('#2a252044', 4, 41, 40, 5, 2);
        // Small wooden counter stand underneath (y = 28..44)
        rect(ink, 4, 27, 40, 17, 2.5);
        rect('#8c5636', 6, 29, 36, 13, 1.5);
        rect('#b57c4b', 6, 28, 36, 4, 1);
        // Microwave outer body (3/4 top-down, y = 7..30)
        rect(ink, 5, 6, 38, 25, 3);
        // Visible top surface (pale warm ivory)
        rect('#dce4dd', 7, 8, 34, 7, 2);
        rect('#eef4ef', 8, 9, 32, 4.5, 1.5);
        line(ink, 1.3, 6, 15, 42, 15);
        // Front face (y = 15..29)
        rect('#c7d4cc', 7, 15.6, 34, 13.4, 1.2);
        // Dark glass oven window on left
        rect(ink, 9, 17.2, 21, 10.2, 1.8);
        rect('#314445', 10.2, 18.4, 18.6, 7.8, 1);
        poly('#7ca6a355', 11.5, 19, 16, 19, 13, 25.5, 10.8, 25.5);
        // Right control panel (clock & two dials)
        rect('#52615c', 32, 17.5, 7, 3.2, 0.8);
        rect('#98d4b5', 33, 18.3, 5, 1.5);
        oval(ink, 35.5, 23, 1.7);
        oval('#e6dfd0', 35.5, 23, 1);
        oval(ink, 35.5, 26.5, 1.5);
        // Interactive yellow sticky note stuck on the microwave top-right / window edge
        g.save();
        g.translate(23, 15.5);
        g.rotate(0.1);
        rect('#2f241c55', -4.5, -3.5, 9.5, 8.5, 1);
        rect(ink, -5, -4.2, 10, 9, 1.2);
        rect('#fff0a8', -4, -3.2, 8, 7, 0.8);
        line('#8b6b47', 0.85, -2.5, -0.8, 2.5, -0.8);
        line('#8b6b47', 0.85, -2.5, 1.4, 1.8, 1.4);
        oval('#c94a38', 0, -2.9, 1.1);
        g.restore();
        break;
      }
      case 54:
        rect(teal, 0, 0, 48, 48);
        for (let y of [2, 44]) {
          rect(gold, 0, y, 48, 2);
          poly(pale, 20, y, 24, y + (y === 2 ? 6 : -6), 28, y);
        }
        break;
      case 52:
      case 53:
      case 55:
      case 59: {
        const upper = t === 52 || t === 53;
        const dy = upper ? -11 : 0;
        const drawHalfWall = () => {
          // Soft floor shadow at bottom
          rect('#2f302844', 0, 42 + dy, 48, 5, 1);
          // Dark mortar silhouette
          rect('#464c42', 0, 17 + dy, 48, 28);
          // Front stone brick face (two staggered courses)
          rect('#625f50', 0, 26 + dy, 48, 18);
          slab(1, 28 + dy, 22, 8, '#8a8571');
          slab(25, 28 + dy, 22, 8, '#837f6c');
          slab(-8, 36 + dy, 22, 8, '#747061');
          slab(16, 36 + dy, 20, 8, '#7b7866');
          slab(38, 36 + dy, 18, 8, '#747061');
          // Top-down coping slab (matches main wall coping #b0aa8f)
          rect('#575849', 0, 17 + dy, 48, 11);
          slab(0, 17 + dy, 48, 10, '#aea98e');
          poly(
            '#d1c7a6',
            1,
            18 + dy,
            45,
            18 + dy,
            41,
            20.5 + dy,
            6,
            20.5 + dy,
            1,
            23.5 + dy,
          );
          line('#7c7762', 1.2, 29, 18 + dy, 26, 22 + dy, 29, 25 + dy);
        };
        const drawBucket = (bx, by, lowerHoop) => {
          if (lowerHoop) oval('#2f241c44', bx + 14, by + 28, 14, 3.8);
          rect(ink, bx, by + 5, 28, 24, 6);
          rect(wood, bx + 2, by + 5, 24, 22, 4);
          for (const px of [bx + 4, bx + 11, bx + 18])
            rect('#c7864d', px, by + 7, 3.5, 18);
          // Upper iron hoop
          rect(dark, bx, by + 12, 28, 3.5);
          if (lowerHoop) rect(dark, bx, by + 21, 28, 3.5);
          // Bucket rim & teal water surface
          oval(ink, bx + 14, by + 5.5, 14, 5.5);
          oval(teal, bx + 14, by + 5.5, 11, 3.6);
          line('#8cc2ad88', 1, bx + 7, by + 5.5, bx + 18, by + 5.5);
        };
        const drawCups = (baseY, cupH, brushLen) => {
          const topY = baseY - cupH;
          const cups = [
            { x: 5, body: '#6b9db0', hi: '#93c2d4', brush: '#e96d54', tilt: -0.22 },
            { x: 15, body: '#e5dcc3', hi: '#f7f1de', brush: '#5b8f74', tilt: 0.16 },
            { x: 25, body: '#7ca882', hi: '#a3cca8', brush: '#e6b84c', tilt: -0.15 },
            { x: 35, body: '#cf826d', hi: '#e8a895', brush: '#5e8bb5', tilt: 0.2 },
          ];
          for (const c of cups) {
            // Tiny contact shadow on the stone coping
            oval('#464c4255', c.x + 4, baseY - 0.3, 4.2, 1.5);
            // Toothbrush handle & white bristles sticking out of the cup
            g.save();
            g.translate(c.x + 4.2, topY + 1);
            g.rotate(c.tilt);
            line(ink, 2.5, 0, 2, 0, -brushLen);
            line(c.brush, 1.3, 0, 2, 0, -(brushLen - 0.3));
            rect(cream, -1.6, -(brushLen + 0.7), 2.4, 2.2, 0.6);
            g.restore();
            // Plastic cup body (slightly tapered)
            poly(
              ink,
              c.x - 0.5,
              topY,
              c.x + 8.5,
              topY,
              c.x + 7.6,
              baseY,
              c.x + 0.4,
              baseY,
            );
            poly(
              c.body,
              c.x + 0.7,
              topY + 1,
              c.x + 7.3,
              topY + 1,
              c.x + 6.6,
              baseY - 1.2,
              c.x + 1.4,
              baseY - 1.2,
            );
            // Cup highlight & rim
            rect(c.hi, c.x + 1.5, topY + 1.7, 2, Math.max(4, cupH - 3.7), 0.5);
            oval(ink, c.x + 4, topY + 0.8, 4.1, 1.4);
            oval('#3d3832', c.x + 4, topY + 0.8, 2.8, 0.8);
          }
        };

        if (t === 59) {
          // Upper-cell right half-wall: bucket tucked BEHIND the wall
          drawBucket(11, 2, false);
          drawHalfWall();
        } else if (t === 53) {
          // Lower-cell right half-wall: half-wall in upper half, bucket IN FRONT of it
          drawHalfWall();
          drawBucket(11, 16, true);
        } else if (t === 52) {
          // Lower-cell left half-wall: half-wall in upper half with rinse cups on top
          drawHalfWall();
          drawCups(14.8, 8.8, 5.2);
        } else {
          // Upper-cell left half-wall: half-wall in lower half with rinse cups on top
          drawHalfWall();
          drawCups(23.8, 10.3, 6.5);
        }
        break;
      }
      case 56:
      case 57:
        doll(0, 1, t === 57);
        break;
      case 58: {
        // Hybrid RPG Maker side-view + 3/4 top-down ascending stone staircase:
        // - Transparent above the stepped top contour so any floor (carpet/wood/stone) blends seamlessly
        // - Tall, clearly visible top-down stone treads (constant 24px span) with strictly parallel top & bottom edges
        // - Shaded stone side-wall beneath the steps anchoring cleanly to the floor
        const stepW = 12;
        const treadH = 24;
        const tops = [3, 8, 13, 18]; // strictly 5px per step; bottoms = [27, 32, 37, 42] (parallel!)
        const treadColors = ['#ddd5b7', '#cfc7a9', '#c1b99c', '#b3ab8f'];
        const riserColors = ['#7c7764', '#726d5c', '#686353', '#5f5a4c'];

        // Soft floor contact shadow
        rect('#25292444', 0, 44, 48, 4);

        for (let i = 0; i < 4; i++) {
          const sx = i * stepW;
          const ty = tops[i];
          const by = ty + treadH; // strictly parallel to ty!

          // 1. Stone side-wall beneath the step (from by down to y = 46)
          rect(ink, sx, by - 1, stepW, 47 - by);
          rect('#525044', sx + 1, by, stepW - 2, 45 - by);
          const shadeGrad = g.createLinearGradient(0, by, 0, 45);
          shadeGrad.addColorStop(0, '#2e2f29cc');
          shadeGrad.addColorStop(0.5, '#52504433');
          shadeGrad.addColorStop(1, '#36352ecc');
          rect(shadeGrad, sx + 1, by, stepW - 2, 45 - by);
          for (let jy = by + 6; jy < 44; jy += 7) {
            line('#35342c', 1, sx + 1, jy, sx + stepW - 1, jy);
          }

          // 2. Tall 3/4 top-down stone tread (clearly visible tread face + right riser lip)
          rect(ink, sx, ty, stepW, treadH + 1, 1.2);
          // Right vertical riser thickness facing the corridor
          rect(riserColors[i], sx + stepW - 3.2, ty + 1, 2.2, treadH - 1);
          // Main top-down stone tread surface
          rect(treadColors[i], sx + 1, ty + 1, stepW - 4, treadH - 2, 0.8);
          // Crisp front-bottom stone lip thickness (parallel bottom edge of tread)
          rect('#88826e', sx + 1, by - 2.6, stepW - 2, 2.2);
          // Soft top & left nosing highlight
          line('#f4edd4aa', 1.1, sx + 1.8, ty + 1.8, sx + stepW - 3.4, ty + 1.8);
          line('#f4edd466', 1, sx + 1.6, ty + 2, sx + 1.6, by - 3);
        }

        // Clean continuous dark base line anchoring the staircase to the floor
        rect(ink, 0, 45, 48, 2);
        break;
      }
    }
  }
  g.restore();
}
g = hero.getContext('2d');
for (let d = 0; d < 4; d++)
  for (let p = 0; p < 3; p++) {
    g.save();
    g.translate(p * 72 + 2, d * 72 + 4);
    g.scale(1.4, 1.4);
    doll(d, p);
    g.restore();
  }
(async () => {
  const tileFlagIdx = process.argv.indexOf('--tile');
  const onlyTile = tileFlagIdx >= 0 ? Number(process.argv[tileFlagIdx + 1]) : null;
  for (const [name, c] of [
    ['Deck', deck],
    ['Ranger', hero],
  ]) {
    const ctx = c.getContext('2d'),
      im = ctx.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < im.data.length; i += 4) {
      const delta = (rand() + rand() - 1) * 14;
      for (let j = 0; j < 3; j++) im.data[i + j] += delta;
    }
    ctx.putImageData(im, 0, 0);
    const dst = path.join(out, name + '.png');
    if (onlyTile !== null && !Number.isNaN(onlyTile)) {
      if (name !== 'Deck') continue;
      const sx = (onlyTile % 12) * 48,
        sy = Math.floor(onlyTile / 12) * 48;
      if (fs.existsSync(dst)) {
        const prev = await loadImage(dst),
          merged = createCanvas(576, 240),
          mg = merged.getContext('2d');
        mg.drawImage(prev, 0, 0);
        mg.clearRect(sx, sy, 48, 48);
        mg.drawImage(c, sx, sy, 48, 48, sx, sy, 48, 48);
        fs.writeFileSync(dst, merged.toBuffer('image/png'));
        console.log(`Updated procedural tile ${onlyTile} in ${dst}`);
        continue;
      }
    }
    fs.writeFileSync(dst, c.toBuffer('image/png'));
    console.log(`Wrote procedural source ${dst}`);
  }
})();
