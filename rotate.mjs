// Whole-cube rotations of the 54-facelet Kociemba string, via 3D coordinates.
// Faces U,R,F,D,L,B = 0..5. Facelet index = face*9 + row*3 + col (row/col as seen
// from outside the face, U up for side faces, F at bottom of U's picture, F at top of D's).
// Axes: x right, y up, z toward the F viewer.
const FACES = 'URFDLB';

// position + outward normal of facelet (face, row, col)
function geom(face, r, c) {
  switch (face) {
    case 0: return { p: [c - 1, 1, r - 1], n: [0, 1, 0] };   // U
    case 1: return { p: [1, 1 - r, 1 - c], n: [1, 0, 0] };   // R
    case 2: return { p: [c - 1, 1 - r, 1], n: [0, 0, 1] };   // F
    case 3: return { p: [c - 1, -1, 1 - r], n: [0, -1, 0] }; // D
    case 4: return { p: [-1, 1 - r, c - 1], n: [-1, 0, 0] }; // L
    case 5: return { p: [1 - c, 1 - r, -1], n: [0, 0, -1] }; // B
  }
}
const GEOM = [];
for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) GEOM.push(geom(f, r, c));
const key = (v) => v.join(',');
const BY_POS_NORM = new Map();
GEOM.forEach((g, i) => BY_POS_NORM.set(key(g.p) + '|' + key(g.n), i));

function matVec(m, v) {
  return [m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2], m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2], m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]];
}
function det(m) {
  return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
}
function transpose(m) { return [[m[0][0], m[1][0], m[2][0]], [m[0][1], m[1][1], m[2][1]], [m[0][2], m[1][2], m[2][2]]]; }

// All 24 rotation matrices: signed permutation matrices with det +1.
const MATS = [];
{
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) for (const s0 of [1, -1]) for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
    const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    m[0][p[0]] = s0; m[1][p[1]] = s1; m[2][p[2]] = s2;
    if (det(m) === 1) MATS.push(m);
  }
}
if (MATS.length !== 24) throw new Error('expected 24 rotations, got ' + MATS.length);

// For rotation k: perm[newIdx] = oldIdx; faceMap[newFace] = oldFace (a move on newFace
// in the rotated frame is a move on oldFace in the original frame, same power).
export const ROTATIONS = MATS.map((m) => {
  const inv = transpose(m); // rotation matrices are orthogonal: inverse = transpose
  const perm = new Array(54);
  for (let ni = 0; ni < 54; ni++) {
    const g = GEOM[ni];
    const op = matVec(inv, g.p);
    const on = matVec(inv, g.n);
    perm[ni] = BY_POS_NORM.get(key(op) + '|' + key(on));
  }
  const faceMap = new Array(6);
  for (let nf = 0; nf < 6; nf++) {
    const n = GEOM[nf * 9 + 4].n;
    const on = matVec(inv, n);
    faceMap[nf] = GEOM.findIndex((g, i) => i % 9 === 4 && key(g.n) === key(on)) / 9 | 0;
  }
  return { perm, faceMap, mat: m };
});

export function rotateFacelets(s, k) {
  const { perm, faceMap } = ROTATIONS[k];
  // newFaceOf[oldFace] = new face the old face lands on (inverse of faceMap)
  const newFaceOf = new Array(6);
  for (let nf = 0; nf < 6; nf++) newFaceOf[faceMap[nf]] = nf;
  const out = new Array(54);
  for (let i = 0; i < 54; i++) {
    const oldLetter = s[perm[i]];
    out[i] = FACES[newFaceOf[FACES.indexOf(oldLetter)]];
  }
  return out.join('');
}

// Map a solution (move numbers) found on the rotated cube back to the original frame.
export function unrotateMoves(moves, k) {
  const { faceMap } = ROTATIONS[k];
  return moves.map((m) => faceMap[(m / 3) | 0] * 3 + (m % 3));
}

// The 3 rotations that put a different face pair on the U/D axis (identity + 2), as rotation indices.
export function axisRotations() {
  // find k whose faceMap sends face 0 (U) to face 1 (R) resp. 2 (F): i.e. old U becomes new R/F... we want
  // rotations where the new U face is old R (faceMap[0]===1) and old F (faceMap[0]===2).
  const out = [0];
  for (let k = 0; k < 24; k++) if (ROTATIONS[k].faceMap[0] === 1) { out.push(k); break; }
  for (let k = 0; k < 24; k++) if (ROTATIONS[k].faceMap[0] === 2) { out.push(k); break; }
  return out;
}
