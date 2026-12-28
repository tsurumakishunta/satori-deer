import { guardHairs } from './fur.js';
import { surface, joint } from './mesh.js';

// The rings run from the nasal pad over the orbits to the back of the skull.
// Columns are x, bridge, jawline, half width in the head atlas, before articulation.
const profile = [
  [22, 722, 724, 2],
  [24, 710, 738, 18],
  [28, 702, 745, 33],
  [34, 696, 755, 45],
  [44, 681, 766, 55],
  [52, 671, 772, 62],
  [60, 661, 775, 68],
  [71, 648, 775, 74],
  [85, 633, 783, 81],
  [100, 615, 790, 88],
  [125, 583, 796, 91],
  [152, 548, 795, 89],
  [175, 515, 790, 88],
  [195, 487, 778, 90],
  [205, 459, 772, 91],
  [215, 434, 768, 93],
  [235, 401, 762, 99],
  [265, 353, 755, 110],
  [280, 329, 753, 118],
  [300, 308, 749, 129],
  [320, 297, 745, 139],
  [340, 287, 741, 148],
  [361, 276, 737, 155],
  [390, 265, 732, 162],
  [426, 256, 723, 166],
  [458, 254, 714, 164],
  [492, 259, 693, 158],
  [530, 276, 662, 143],
  [572, 318, 628, 114],
  [602, 364, 584, 82],
  [624, 414, 536, 48],
  [633, 460, 489, 14],
  [634, 474, 476, 1],
];
function detail(rows) {
  const expanded = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i],
      b = rows[i + 1];
    const count = Math.ceil((b[0] - a[0]) / 5);
    for (let j = 0; j < count; j++) expanded.push(a.map((v, k) => v + ((b[k] - v) * j) / count));
  }
  return [...expanded, rows.at(-1)];
}
const sections = detail(profile);
const gaussian = (x, y) => Math.exp(-x * x - y * y);

export function sculptFace(parent, material) {
  return surface(parent, material, sections.length, 96, (i, u, c, s) => {
    const [x, bridge, jaw, w] = sections[i];
    const y = bridge + (1 - c) * 0.5 * (jaw - bridge);
    const socket = gaussian((x - 331) / 53, (y - 464) / 47);
    const cornea = gaussian((x - 336) / 31, (y - 465) / 23);
    const brow = gaussian((x - 327) / 69, (y - 416) / 31);
    const cheek = gaussian((x - 383) / 87, (y - 601) / 78);
    const nose = gaussian((x - 58) / 22, (y - 731) / 12);
    const lip = gaussian((x - 142) / 69, (y - 747 + 0.29 * (x - 142)) / 7);
    const width = w - 5 * socket + 12 * cornea + 9 * brow + 7 * cheek - 11 * nose - 5 * lip;
    const z = s * width * (1 - 0.109 * c * c);
    // Keep projection off the white perimeter, preserving the eye and lip line.
    const tx = Math.min(x + Math.max(0, 1 - (x - 22) / 42) * 6, 485 + Math.max(0, x - 485) * 0.26);
    const ty = y + c ** 3 * (x < 100 ? 4 : 13);
    const tone = 1 - 0.08 * socket - 0.13 * lip;
    return [x - 488, 500 - y, z, [tone, tone, tone], tx, ty];
  });
}

// The pinna folds inwards at the front and has a convex, darker back.
const earRows = [
  [360, 539, 19],
  [338, 547, 39],
  [313, 551, 62],
  [280, 557, 78],
  [235, 559, 91],
  [199, 559, 96],
  [164, 562, 89],
  [121, 567, 78],
  [82, 575, 59],
  [52, 584, 38],
  [34, 594, 20],
  [27, 598, 5],
  [26, 598, 0.5],
];
export function pinna(parent, material, side) {
  const pivot = joint([8, 132, side * 97], parent);
  const ear = joint([0, 0, 0], pivot);
  ear.scale.z = side;
  const shell = surface(ear, material, earRows.length, 40, (i, u, c, s) => {
    const [y, x, r] = earRows[i],
      h = 363 - y;
    const a = s * r;
    const cup = 0.57 * Math.max(0, c) ** 4 - 0.43 * c;
    const tone = 0.87 + 0.13 * u - 0.035 * c;
    const tx = x + a * 0.94;
    const ty = Math.min(336, y + 7);
    return [
      h * 0.17 + cup * r,
      0.8 * h - 0.528 * a,
      0.535 * h + 0.8 * a,
      c >= 0 ? [tone, tone, tone] : [0.66, 0.57, 0.55],
      tx,
      ty,
    ];
  });
  guardHairs(shell, 'ear', 1250);
  return pivot;
}
