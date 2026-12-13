import { N } from './constants';

export type Matrix = number[][];

function randSign() {
  return Math.random() < 0.5 ? -1 : 1;
}

function randRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export function qrDecompose(M: Matrix): { Q: Matrix; R: Matrix } {
  const Q = Array.from({ length: N }, () => Array(N).fill(0));
  const R = Array.from({ length: N }, () => Array(N).fill(0));

  for (let j = 0; j < N; j++) {
    const v = M.map((row) => row[j]);
    for (let i = 0; i < j; i++) {
      let dot = 0;
      for (let r = 0; r < N; r++) dot += Q[r][i] * M[r][j];
      R[i][j] = dot;
      for (let r = 0; r < N; r++) v[r] -= dot * Q[r][i];
    }
    let norm = Math.sqrt(v.reduce((acc, x) => acc + x * x, 0));
    if (norm < 1e-12) norm = 1e-12;
    R[j][j] = norm;
    for (let r = 0; r < N; r++) Q[r][j] = v[r] / norm;
  }
  return { Q, R };
}

export function matMul(X: Matrix, Y: Matrix): Matrix {
  const res = Array.from({ length: N }, () => Array(N).fill(0));
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      let sum = 0;
      for (let m = 0; m < N; m++) sum += X[i][m] * Y[m][j];
      res[i][j] = sum;
    }
  }
  return res;
}

export function transpose(M: Matrix): Matrix {
  return M[0].map((_, c) => M.map((r) => r[c]));
}

export function cloneMatrix(M: Matrix): Matrix {
  return M.map((row) => row.slice());
}

/** Random symmetric A_0 = Q D Q^T with a well-separated spectrum (same as the HTML widget). */
export function generateFastConvergingMatrix(): Matrix {
  const eigs = [
    randSign() * randRange(7.5, 9.5),
    randSign() * randRange(3.2, 4.4),
    randSign() * randRange(1.2, 1.8),
    randSign() * randRange(0.2, 0.5),
  ];

  const Rnd = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => Math.random() * 2 - 1),
  );
  const { Q } = qrDecompose(Rnd);

  const D = Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, (_, j) => (i === j ? eigs[i] : 0)),
  );

  return matMul(matMul(Q, D), transpose(Q));
}

export function offDiagonalNorm(M: Matrix): number {
  let sum = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < i; j++) sum += M[i][j] * M[i][j];
  }
  return Math.sqrt(sum);
}
