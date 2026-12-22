const paths: Record<string, string> = {
  map: 'M3 6L10 3L22 6L29 3V26L22 29L10 26L3 29Z M10 3V26M22 6V29',
  reset: 'M6 11A11 11 0 1 1 5 20 M5 4V12H13',
  folder: 'M3 24V6H13L16 10H28V14M3 26L7 14H30L26 26Z',
  hand: 'M10 27L3 17Q3 13 7 15L11 18V6Q13 2 15 6V15V4Q17 0 19 4V15V6Q21 3 23 6V16V10Q25 7 27 10V21L23 28Z',
  lock: 'M7 14H25V28H7Z M10 14V9A6 6 0 1 1 22 9V14M16 20V23',
  check: 'M4 17L12 25L28 7',
  cross: 'M6 6L26 26M6 26L26 6',
  next: 'M3 16H28M19 7L28 16L19 25',
  back: 'M29 16H4M13 7L4 16L13 25',
  down: 'M16 3V28M7 19L16 28L25 19',
  up: 'M16 29V4M7 13L16 4L25 13',
  a: 'M16 4L29 27H3Z',
  s: 'M16 4A12 12 0 1 0 16.01 4Z',
  m: 'M16 2L30 16L16 30L2 16Z',
  d: 'M5 5H27V27H5Z',
  sun: 'M16 2L19 12L28 16L19 19L16 30L13 19L4 16L13 12Z',
  earth: 'M16 3A13 13 0 1 0 16.01 3ZM3 16H29M16 3Q3 16 16 29Q29 16 16 3Z',
  eye: 'M2 16Q16 -2 30 16Q16 34 2 16ZM16 12A4 4 0 1 0 16.01 12Z',
  key: 'M13 7A6 6 0 1 0 14 14L27 27M21 21L26 16M25 25L29 21Z',
  card: 'M7 3H25V29H7ZM16 9L21 16L16 23L11 16Z',
  book: 'M4 7Q10 5 16 8Q22 5 28 7V26Q22 24 16 27Q10 24 4 26ZM16 8V27',
  ext: 'M18 5H27V14M27 5L15 17M23 18V26H6V9H14',
  wave: 'M2 12Q6 7 11 12T21 12T31 12M2 21Q6 16 11 21T21 21T31 21',
  bars: 'M5 4V28M12 4V28M20 4V28M27 4V28M2 8H30M2 24H30',
  codex: 'M5 5H21L27 11V27H5Z M21 5V11H27 M10 15H22 M10 20H18 M10 10H15',
};

export const icon = (k: string, off = false, cls = '') =>
  '<svg class="' +
  [off ? 'off' : '', cls].filter(Boolean).join(' ') +
  '" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>';

export const runes = ['a', 's', 'm', 'd'] as const;
