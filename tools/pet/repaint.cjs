const { createCanvas, loadImage } = require('@napi-rs/canvas'),
  fs = require('fs'),
  path = require('path');
const root = path.resolve(__dirname, '../../public/pet');
const dir = path.join(__dirname, 'e20');
const read = (name) => loadImage(path.join(dir, name + '.png'));
const save = (name, c) =>
  fs.writeFileSync(path.join(dir, name + '.png'), c.toBuffer('image/png'));
const range = (i, n) => Array.from({ length: n }, (_, j) => i + j);
const groups = {
  stone: [4, 192, range(0, 16)],
  room: [3, 232, [16, 17, 18, 19, 20, 21, 22, 23, 24]],
  hero: [3, 190, range(0, 12)],
  decor: [3, 232, [25, 26, 27, 28, 29, 30, 31, 32, 33]],
  study: [3, 234, range(34, 9)],
  iron: [3, 236, range(43, 9)],
  passage: [3, 236, range(52, 8)],
};
const coord = (i, n, s) => [(i % n) * s, Math.floor(i / n) * s];
function layout(name) {
  const [cols, size, ids] = groups[name],
    walk = name === 'hero',
    unit = walk ? 72 : 48,
    step = walk ? 192 : 768 / cols;
  return ids.map((id, j) => ({
    id,
    unit,
    from: [...coord(id, walk ? 3 : 12, unit), unit, unit],
    to: [...coord(j, cols, step).map((a) => a + (step - size) / 2), size, size],
  }));
}
async function guides() {
  for (const sub of ['source', 'guides', 'raw'])
    fs.mkdirSync(path.join(dir, sub), { recursive: true });
  for (const name of ['Deck', 'Ranger']) {
    const src = path.join(root, name + '.png'),
      dst = path.join(dir, 'source', name + '.png');
    if (!fs.existsSync(dst)) fs.copyFileSync(src, dst);
  }
  for (const name of Object.keys(groups)) {
    const c = createCanvas(name === 'hero' ? 576 : 768, 768),
      g = c.getContext('2d'),
      im = await read('source/' + (name === 'hero' ? 'Ranger' : 'Deck'));
    g.fillStyle = '#f6e9c9';
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    for (const { from, to } of layout(name)) g.drawImage(im, ...from, ...to);
    save('guides/' + name, c);
  }
}
if (require.main === module) guides();
module.exports = {
  read,
  save,
  dir,
  root,
  groups,
  layout,
  createCanvas,
  fs,
  path,
};
