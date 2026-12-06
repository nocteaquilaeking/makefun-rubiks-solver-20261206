// Whole-cube reorientation for the multi-axis two-phase experiment.
//
// The kit's solve() fixes U/D as the phase-1 axis. To try another axis we
// rotate the whole cube in space so a different opposite-face pair becomes
// U/D, run the same solve(), then map the returned moves back.
//
// Derivation, from the facelet net in cube.mjs's header (faces U R F D L B,
// nine facelets each, row by row as seen from outside with U up for R, F, L
// and B, F at the bottom of U's picture and at the top of D's):
//
//   3D model, x right (R+), y up (U+), z out of F (F+):
//     U(r,c) = (c-1, +1, r-1)   R(r,c) = (+1, 1-r, 1-c)
//     F(r,c) = (c-1, 1-r, +1)   D(r,c) = (c-1, -1, 1-r)
//     L(r,c) = (-1, 1-r, c-1)   B(r,c) = (1-c, 1-r, -1)
//   (checked against CORNER_FACELET / EDGE_FACELET in cube.mjs: e.g. U9, R1
//   and F3 all sit at (1,1,1), the URF corner; B is read facing south, so
//   its columns run x = +1 -> -1, unlike F's.)
//
// A rotation R moves the sticker at old slot j to the new slot i whose
// position/normal are R of j's. The new facelet string takes that sticker's
// letter, relabelled so the centre now on face g is called g (fromFacelets
// requires each centre facelet to carry its own face's letter, and centres do
// move under a whole-cube rotation, unlike under face turns).
//
// A move in the reoriented frame is a clockwise turn of a new face as seen
// from outside it; the rigid rotation preserves clockwise, so it maps to the
// clockwise turn of the old face that rotated into it, with the same power.

import { FACES } from './cube.mjs';

const SLOT = []; // {pos, nrm} per facelet index, from the 3D model above.
for (let f = 0; f < 6; f++) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let pos;
      if (f === 0) pos = [c - 1, 1, r - 1];
      else if (f === 1) pos = [1, 1 - r, 1 - c];
      else if (f === 2) pos = [c - 1, 1 - r, 1];
      else if (f === 3) pos = [c - 1, -1, 1 - r];
      else if (f === 4) pos = [-1, 1 - r, c - 1];
      else pos = [1 - c, 1 - r, -1];
      const nrm = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]][f];
      SLOT.push({ pos, nrm });
    }
  }
}

const key = (p, n) => p.join(',') + '|' + n.join(',');
const SLOT_BY_KEY = new Map(SLOT.map((s, i) => [key(s.pos, s.nrm), i]));
const FACE_BY_NORMAL = new Map([[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]].map((n, f) => [n.join(','), f]));

// Rotations as [x, y, z] -> [x, y, z]; each entry names the face pair that
// becomes U/D after the rotation (the rotation is old-coords -> new-coords).
const ROT = {
  // identity: U/D stays the phase-1 axis.
  UD: (v) => v,
  // Rx(-90 deg): (x,y,z) -> (x,z,-y); F's normal (0,0,1) -> (0,1,0) = U.
  FB: ([x, y, z]) => [x, z, -y],
  // Rz(+90 deg): (x,y,z) -> (-y,x,z); R's normal (1,0,0) -> (0,1,0) = U.
  RL: ([x, y, z]) => [-y, x, z],
};
const ROT_INV = {
  UD: (v) => v,
  // Rx(+90 deg): (x,y,z) -> (x,-z,y).
  FB: ([x, y, z]) => [x, -z, y],
  // Rz(-90 deg): (x,y,z) -> (y,-x,z).
  RL: ([x, y, z]) => [y, -x, z],
};

function buildAxis(name) {
  const R = ROT[name];
  const Ri = ROT_INV[name];
  // source[i]: old slot whose sticker moves to new slot i.
  const source = SLOT.map((s) => SLOT_BY_KEY.get(key(Ri(s.pos), Ri(s.nrm))));
  if (source.some((j) => j === undefined)) throw new Error('reorientation has no source slot for ' + name);
  // relabel: old face letter -> new face letter. Old face f (normal n) moves
  // to the face whose normal is R(n).
  const relabel = {};
  for (let f = 0; f < 6; f++) {
    const g = FACE_BY_NORMAL.get(R(SLOT[9 * f + 4].nrm).join(','));
    relabel[FACES[f]] = FACES[g];
  }
  // faceMap: new face index -> old face index (for mapping moves back).
  // New face f has normal n; the old face that rotated into it has normal Ri(n).
  const faceMap = [];
  for (let f = 0; f < 6; f++) faceMap.push(FACE_BY_NORMAL.get(Ri(SLOT[9 * f + 4].nrm).join(',')));
  return { name, source, relabel, faceMap };
}

export const AXES = ['UD', 'FB', 'RL'].map(buildAxis);
export const AXIS_BY_NAME = Object.fromEntries(AXES.map((a) => [a.name, a]));

/** The facelet string of the cube rotated so `axis` becomes the U/D pair. */
export function reorient(facelets, axis) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[i] = axis.relabel[facelets[axis.source[i]]];
  return out.join('');
}

/** Inverse of reorient for the same axis: rotate back and un-relabel. */
export function reorientBack(facelets, axis) {
  // The inverse rotation's own relabel is the inverse substitution, and its
  // source map is the inverse permutation; derive both from the axis data.
  const invRelabel = {};
  for (const [oldL, newL] of Object.entries(axis.relabel)) invRelabel[newL] = oldL;
  const invSource = new Array(54);
  for (let i = 0; i < 54; i++) invSource[axis.source[i]] = i;
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[i] = invRelabel[facelets[invSource[i]]];
  return out.join('');
}

/** Map move numbers found in the reoriented frame back to the original cube. */
export function mapMovesBack(moves, axis) {
  return moves.map((m) => axis.faceMap[(m / 3) | 0] * 3 + (m % 3));
}
