export const strassenSnippets = {
  javascript: `function strassen(A, B) {
  const n = A.length;
  if (n === 1) return [[A[0][0] * B[0][0]]];

  const [A11, A12, A21, A22] = splitQuadrants(A);
  const [B11, B12, B21, B22] = splitQuadrants(B);

  const M1 = strassen(add(A11, A22), add(B11, B22));
  const M2 = strassen(add(A21, A22), B11);
  const M3 = strassen(A11, sub(B12, B22));
  const M4 = strassen(A22, sub(B21, B11));
  const M5 = strassen(add(A11, A12), B22);
  const M6 = strassen(sub(A21, A11), add(B11, B12));
  const M7 = strassen(sub(A12, A22), add(B21, B22));

  const C11 = add(sub(add(M1, M4), M5), M7);
  const C12 = add(M3, M5);
  const C21 = add(M2, M4);
  const C22 = add(add(sub(M1, M2), M3), M6);

  return combineQuadrants(C11, C12, C21, C22);
}`,
};

export const STRASSEN_CODE_LINE_COUNT =
  strassenSnippets.javascript.split("\n").length;
