import * as T from 'three';
import { deerskin, scale, hooves } from './body.js';
import { joint, surface, stroke, rgb, mix } from './mesh.js';
import { sculptFace, pinna } from './face.js';
import { guardHairs } from './fur.js';
import { pelage } from './pelt.js';

const { sin, cos, pow, max } = Math;

function antlers(head, mat, side, young) {
  const rack = joint([-68, 210, side * 79], head);
  const size = (young ? 0.63 : 0.96) / head.scale.x;
  rack.scale.set(size, size * (side > 0 ? 0.98 : 1.033), size * side);
  rack.rotation.y = side > 0 ? -0.048 : -0.024;
  const burr = rgb(0x523628),
    dark = rgb(0x785137),
    tip = rgb(0xd9bb87);
  // The brow tine grows forward and the main beam sweeps back from the pedicle.
  stroke(
    rack,
    mat,
    [
      [0, -27, 0, 16],
      [3, 15, 4, 17],
      [6, 31, 9, 15],
      [21, 63, 23, 14],
      [42, 90, 42, 12],
      [68, 122, 67, 11.4],
      [93, 165, 89, 10.8],
      [111, 198, 103, 10.5],
      [121, 231, 113, 9.4],
      [134, 263, 121, 8.6],
      [146, 291, 123, 7.8],
      [154, 321, 121, 6.4],
      [155, 354, 111, 4],
      [151, 389, 99, 0.3],
    ],
    burr,
    tip,
    16
  );
  stroke(
    rack,
    mat,
    [
      [16, 53, 19, 12.5],
      [11, 78, 35, 10.3],
      [-8, 109, 49, 8.4],
      [-22, 144, 57, 6.2],
      [-29, 176, 57, 3.9],
      [-30, 206, 52, 0.3],
    ],
    dark,
    tip,
    14
  );
  stroke(
    rack,
    mat,
    [
      [103, 184, 98, 9],
      [101, 213, 117, 8.5],
      [88, 249, 132, 6],
      [80, 281, 138, 3.8],
      [79, 309, 140, 0.4],
    ],
    dark,
    tip,
    12
  );
  if (!young)
    stroke(
      rack,
      mat,
      [
        [139, 271, 122, 8.5],
        [159, 296, 135, 6.7],
        [187, 320, 146, 5],
        [203, 342, 146, 3.1],
        [216, 370, 139, 0.35],
      ],
      rgb(0x9e7048),
      tip,
      12
    );
  // Irregular fluting around the coronet.
  surface(rack, mat, 7, 44, (i, u, c, s, v) => {
    const r = (13 + 7 * sin(u * Math.PI)) * (1 + 0.055 * cos(69 * v) + 0.064 * sin(42 * v));
    return [5 - c * r, 14 + u * 16, 7 + s * r, mix(dark, burr, u), u * 17, v * 112];
  });
}
function feet(parent, mat, stance) {
  for (const [x, z] of hooves) {
    for (const side of [-1, 1]) {
      const rows = [
        [3, 32, 11, 6, 6],
        [2, 26, 18, 9, 7],
        [-7, 13, 25, 11, 9],
        [-11, 3, 27, 11, 11],
        [-11, 1, 25, 10, 11],
        [-11, 0.5, 2, 2, 11],
      ];
      surface(
        parent,
        mat,
        rows.length,
        16,
        (i, u, c, s) => {
          const [dx, y, r, w, k] = rows[i];
          return [
            x + dx - c * r + (x < 0 ? Math.sign(z) * stance : 0),
            y,
            z + side * k + s * w,
            mix(rgb(0x55433a), rgb(0x201d22), u),
          ];
        },
        true
      );
    }
  }
}
function brush(parent, mat) {
  const tail = joint([365, 715, 0], parent);
  const rows = [
    [0, 0, 10, 12],
    [31, -20, 38, 44],
    [52, -60, 45, 58],
    [61, -110, 36, 51],
    [61, -146, 23, 31],
    [57, -184, 0.8, 0.7],
  ];
  const tuft = surface(
    tail,
    mat,
    rows.length,
    28,
    (i, u, c, s) => {
      const [x, y, r, w] = rows[i];
      return [x - c * r, y, s * w, [0.96, 0.95, 0.96], 1248 - c * 15, 311 + u * 137];
    },
    true
  );
  guardHairs(tuft, 'tail', 1260);
  return tail;
}

export function createDeer(kind = 1) {
  const root = new T.Group();
  const body = joint([0, 0, 0], root);
  body.scale.setScalar(scale);
  const neck = joint([-315, 562, 0], body);
  const materials = pelage(kind, neck.position);
  const control = materials.controls;
  body.add(guardHairs(new T.Mesh(deerskin(), materials.body), 'body', 14600));
  feet(body, materials.hoof, control.stance.value);
  const tail = brush(body, materials.tail);
  const head = joint([-180, 261, 0], neck);
  head.scale.setScalar(0.388);
  guardHairs(sculptFace(head, materials.face), 'face', 3900);
  const ears = [-1, 1].map((side) => {
    if (kind !== 0) antlers(head, materials.antler, side, kind === 2);
    return pinna(head, materials.ear, side);
  });
  const mouth = joint([-451, -259, 0], head);
  const halo = joint([-85, 136, 0], head);
  const offset = kind * 2.91;
  function animate(t, look, chew, yaw, turn, rapture) {
    const p = t + offset;
    const breath = sin(p * 1.81);
    const watch = sin(p * 0.62) * 0.067 + 0.026 * sin(2.21 * p);
    const idle = (1 - chew) * max(0, 1 - look * 4);
    const forage = idle * (0.095 + 0.065 * sin(1.09 * p)) * (kind === 2 ? 1 : kind === 0 ? -0.58 : 0);
    const chewCycle = p * 17;
    root.rotation.y = yaw;
    neck.rotation.z = 0.097 + breath * 0.011 - 0.234 * look + chew * 0.44 + forage;
    neck.rotation.y = 0.31 * turn + 0.026 * sin(p * 1.12);
    neck.updateMatrix();
    control.neckTurn.value.setFromMatrix4(neck.matrix);
    head.rotation.order = 'YXZ';
    head.rotation.y = turn * 0.78 + watch - 0.049 * look + chew * 0.105;
    head.rotation.z =
      0.08 + 0.019 * sin(p * 1.3) - 0.697 * look + chew * (0.26 + 0.023 * sin(chewCycle)) + forage * 0.67;
    head.rotation.x = 0.026 * sin(p * 0.875) + chew * 0.044;
    control.breath.value = breath;
    control.halo.value = look * look * 0.52 + rapture * 0.56;
    control.bite.value = chew * (0.5 + 0.5 * sin(chewCycle));
    control.grind.value = chew * cos(chewCycle);
    control.blink.value = pow(max(0, cos(0.82 + p * 1.41 + 0.21 * sin(p * 1.733))), 149);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        ear = ears[i];
      const twitch = pow(max(0, sin(p * 1.8 + i * 2.53)), 38);
      ear.rotation.x =
        s * ((i ? 0.1 : 0.233) + 0.056 * sin(p * 1.42 + i) + 0.23 * twitch - 0.117 * look + 0.19 * chew);
      ear.rotation.y = s * ((i ? 0.53 : -0.131) + 0.072 * sin(p * 0.98 + i * 4) + 0.36 * twitch - 0.1 * look);
      ear.rotation.z = -0.044 + sin(0.94 * p + i) * 0.036;
    }
    tail.rotation.x = 0.073 * sin(p * 3.17) + 0.42 * pow(max(0, sin(p * 1.35)), 21);
    tail.rotation.z = 0.049 + 0.14 * pow(max(0, sin(p * 1.35)), 21);
  }
  return { root, halo, mouth, head, animate };
}
