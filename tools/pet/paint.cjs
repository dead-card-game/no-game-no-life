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
function book(x, y, c) {
  rect(ink, x, y, 24, 7, 2);
  rect(c, x, y, 24, 5, 1);
  rect(cream, x + 4, y + 2, 19, 3);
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
      case 16:
        rect(ink, 2, 8, 44, 34, 4);
        rect(wood, 4, 9, 40, 27, 2);
        rect('#ebc883', 6, 12, 36, 21, 5);
        rect(cream, 6, 13, 12, 18, 4);
        rect('#b64d35', 18, 12, 22, 25, 3);
        rect('#e37742', 19, 13, 20, 16, 2);
        rect(gold, 22, 12, 3, 24);
        for (let x of [2, 41]) rect(wood, x, 4, 5, 38, 2);
        break;
      case 17:
      case 33:
        for (let i = 0; i < (t === 17 ? 32 : 12); i++) {
          let x = rand() * 31,
            y = 17 + rand() * 20;
          line(i % 2 ? gold : '#b1833f', 2, x, y, x + 11, y - 6 + rand() * 11);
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
      case 19:
        book(8, 31, teal);
        book(12, 25, red);
        book(10, 19, wood);
        break;
      case 20:
      case 21:
        rect(ink, 6, 10, 36, 30, 4);
        rect(wood, 8, 12, 32, 25);
        rect(pale, 8, 11, 32, 6);
        line(pale, 3, 10, 34, 37, 17);
        break;
      case 23:
        oval(ink, 23, 28, 14, 12);
        oval('#efe3be', 23, 26, 13, 12);
        rect(cream, 16, 32, 14, 8);
        for (let x of [17, 29]) oval(dark, x, 28, 4);
        break;
      case 24:
      case 26:
      case 35:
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
        for (let x of [14, 34]) {
          for (let i = 0; i < 5; i++) {
            oval(dark, x, 5 + 6 * i, 3, 5);
            oval(steel, x, 5 + 6 * i, 1, 3);
          }
          oval(dark, x, 34, 8);
          oval('#bfb398', x, 34, 5);
        }
        break;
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
      case 52:
      case 53:
        oval('#827764', 24, 27, 20, 16);
        oval('#273c38', 24, 26, 19, 15);
        if (t === 47 || t === 53) {
          g.translate(-11, 8);
          g.rotate(-0.34);
        }
        oval(dark, 24, 25, 19, 15);
        oval('#9b987f', 24, 24, 18, 14);
        oval('#243a39', 24, 24, 15, 11);
        for (let x = 14; x <= 34; x += 5) rect(steel, x, 13, 2, 22);
        if (t >= 52) shine(24, 22, 24);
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
      case 34:
        oval(wood, 24, 31, 14, 8);
        oval(cream, 24, 28, 15, 7);
        oval('#c07436', 24, 28, 11, 4);
        break;
      case 36:
        rect(ink, 0, 2, 48, 45, 2);
        for (let j = 0; j < 3; j++) {
          for (let a = 0; a < 8; a++) {
            let h = 6 + rand() * 5,
              x = 4 + a * 5,
              y = 16 + j * 13;
            rect(
              [teal, red, pale, '#84874a'][Math.floor(rand() * 4)],
              x,
              y - h,
              4,
              h,
            );
            rect(gold, x, y - 4, 4, 1);
          }
          rect(wood, 1, 16 + j * 13, 46, 3);
        }
        rect('#b47e4d', 0, 2, 48, 4);
        break;
      case 37:
      case 38:
      case 39:
      case 40:
        rect(teal, 0, 0, 48, 48);
        if (t === 37) line(cream, 3, 24, 9, 39, 36, 9, 36, 24, 9);
        if (t === 38) {
          oval(cream, 24, 24, 14);
          oval(teal, 24, 24, 11);
        }
        if (t === 39) line(cream, 3, 24, 7, 40, 24, 24, 41, 8, 24, 24, 7);
        if (t === 40) line(cream, 3, 11, 11, 37, 11, 37, 37, 11, 37, 11, 11);
        break;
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
      case 51:
      case 59:
        shine(24, 24, 24);
        star('#fffed7', 24, 24, 19);
        break;
      case 54:
        rect(teal, 0, 0, 48, 48);
        for (let y of [2, 44]) {
          rect(gold, 0, y, 48, 2);
          poly(pale, 20, y, 24, y + (y === 2 ? 6 : -6), 28, y);
        }
        break;
      case 55:
        rect('#434d43', 0, 8, 48, 32);
        rect(steel, 0, 10, 48, 20);
        rect('#a3ad8e', 0, 13, 48, 5);
        for (let x of [1, 40]) rect(wood, x, 6, 7, 37);
        break;
      case 56:
      case 57:
        doll(0, 1, t === 57);
        break;
      case 58:
        for (let y = 0; y < 48; y += 12) slab(0, y, 48, 12, '#b99063');
        break;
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
