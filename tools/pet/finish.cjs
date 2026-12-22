const {
  read,
  save,
  dir,
  root,
  groups,
  layout,
  createCanvas,
  fs,
  path,
} = require('./repaint.cjs');
const { loadImage } = require('@napi-rs/canvas');
const stats = [];
const clamp = (n, min = 0, max = 255) => Math.min(max, Math.max(min, n));
function sample(im, box, s) {
  const g = createCanvas(s, s).getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, ...box, 0, 0, s, s);
  return g.getImageData(0, 0, s, s);
}
function blend(source, paint, id, s) {
  const a = source.data,
    b = paint.data,
    delta = new Float32Array(a.length);
  const hero = s === 72,
    stone = !hero && id < 16;
  const detail = [
    17, 19, 24, 27, 28, 29, 31, 33, 37, 38, 39, 40, 44, 45, 46, 47, 48, 49, 50,
    51, 52, 53, 54, 59,
  ].includes(id);
  const mean = [0, 0, 0],
    weight = [0, 0, 0],
    before = [0, 0, 0],
    after = [0, 0, 0];
  let total = 0;
  for (let i = 0; i < a.length; i += 4) {
    const x = (i / 4) % s,
      y = Math.floor(i / 4 / s),
      alpha = a[i + 3] / 255;
    let amount = hero
      ? 0.85
      : stone
        ? id < 12
          ? 0.95
          : 0.72
        : detail
          ? 0.47
          : 0.79;
    if (hero && y > 53) amount = 0.47;
    if (hero && y > 41 && y < 53 && a[i] > 190 && a[i + 2] < 110) amount = 0.37;
    if (stone || id === 54)
      amount *= clamp(Math.min(x, y, s - x - 1, s - y - 1) / 4, 0, 1);
    if (!stone && b[i] > 224 && b[i + 1] > 207 && b[i + 2] > 173 && a[i] < 165)
      amount *= 0.1;
    if (hero && y >= 27 && y <= 39 && id < 9 && a[i] < 90) amount *= 0.56;
    if (hero && y >= 43 && y <= 55) amount *= 0.68;
    if (!hero && [25, 42, 43].includes(id)) amount *= 0.7;
    let strength = amount * clamp(alpha * 2, 0, 1);
    delta[i + 3] = strength;
    total += alpha;
    for (let j = 0; j < 3; j++) {
      before[j] += a[i + j] * alpha;
      const sharp =
        x > 0 && y > 0 && x < s - 1 && y < s - 1
          ? b[i + j] -
            (b[i + j - 4] +
              b[i + j + 4] +
              b[i + j - s * 4] +
              b[i + j + s * 4]) /
              4
          : 0;
      delta[i + j] =
        clamp(
          b[i + j] - a[i + j] + 0.72 * sharp,
          stone ? -60 : -100,
          stone ? 60 : 100,
        ) * strength;
      mean[j] += delta[i + j] * alpha;
      weight[j] += strength * alpha;
    }
  }
  for (let i = 0; i < a.length; i += 4)
    for (let j = 0; j < 3; j++) {
      a[i + j] += delta[i + j] - (mean[j] / (weight[j] || 1)) * delta[i + 3];
      after[j] += (a[i + j] * a[i + 3]) / 255;
    }
  stats.push({
    sheet: hero ? 'Ranger' : 'Deck',
    id,
    drift: before.map((n, i) => (after[i] - n) / total),
  });
  return source;
}
async function make(hero) {
  const name = hero ? 'Ranger' : 'Deck',
    im = await read('source/' + name),
    out = createCanvas(im.width, im.height),
    g = out.getContext('2d');
  for (const group in groups) {
    if (hero !== (group === 'hero')) continue;
    const raw = await read('raw/' + group),
      alt = fs.existsSync(path.join(dir, 'raw', group + '2.png'))
        ? await read('raw/' + group + '2')
        : null;
    for (const { id, unit, from, to } of layout(group)) {
      const src = sample(im, from, unit);
      const useAlt = alt && (!hero ? [16, 17, 19, 24].includes(id) : false);
      if (!hero && id < 4) {
        to[0] += id % 2 ? 5 : 44;
        to[1] += 53;
        to[2] = 133;
        to[3] = 125;
      }
      const paint = sample(useAlt ? alt : raw, to, unit);
      if (hero && id % 3 !== 1) {
        // The hood and face move up by one template unit on alternate steps.
        const ref = sample(raw, layout(group)[id - (id % 3) + 1].to, unit);
        for (let y = 0; y < 51; y++)
          for (let x = 0; x < unit; x++)
            for (let c = 0; c < 3; c++) {
              const i = 4 * (x + y * unit) + c;
              paint.data[i] +=
                (ref.data[i + unit * 4] - paint.data[i]) *
                clamp((50 - y) / 6, 0, 1);
            }
      }
      g.putImageData(blend(src, paint, id, unit), from[0], from[1]);
    }
  }
  save(name, out);
  const scale = hero ? 2 : 1,
    compare = createCanvas(
      (im.width * 2 + 36) * scale,
      (im.height + 24) * scale,
    ),
    h = compare.getContext('2d');
  h.fillStyle = '#ece2c5';
  h.fillRect(0, 0, compare.width, compare.height);
  h.scale(scale, scale);
  h.drawImage(im, 12, 12);
  h.drawImage(out, 24 + im.width, 12);
  save('compare-' + name, compare);
}
(async () => {
  const tileFlagIdx = process.argv.indexOf('--tile');
  if (tileFlagIdx >= 0) {
    const id = Number(process.argv[tileFlagIdx + 1]);
    const sx = (id % 12) * 48,
      sy = Math.floor(id / 12) * 48;
    const targetPath = path.join(root, 'Deck.png');
    const [prev, src, raw] = await Promise.all([
      loadImage(targetPath),
      read('source/Deck'),
      read('raw/tile' + id),
    ]);
    const out = createCanvas(576, 240),
      g = out.getContext('2d');
    g.drawImage(prev, 0, 0);
    g.putImageData(
      blend(
        sample(src, [sx, sy, 48, 48], 48),
        sample(raw, [76, 76, 232, 232], 48),
        id,
        48,
      ),
      sx,
      sy,
    );
    fs.writeFileSync(targetPath, out.toBuffer('image/png'));
    console.log(`Blended E20 tile ${id} into ${targetPath}`);
    return;
  }
  await make(false);
  await make(true);
  fs.writeFileSync(
    path.join(dir, 'delta.json'),
    JSON.stringify(stats, null, 2),
  );
  console.log(
    stats.length,
    'cells, maximum mean RGB shift',
    Math.max(...stats.flatMap((row) => row.drift.map(Math.abs))),
  );
})();
