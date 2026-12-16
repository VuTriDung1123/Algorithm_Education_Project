export const zAlgoSnippets = {
  javascript: `function zAlgorithm(T, P, sep = "$") {
  const S = P + sep + T;
  const len = S.length, m = P.length;
  const Z = Array(len).fill(0), matches = [];
  let L = 0, R = 0;
  for (let i = 1; i < len; i++) {
    if (i <= R && Z[i - L] < R - i + 1) {
      Z[i] = Z[i - L];
    } else {
      if (i <= R) Z[i] = R - i + 1;
      while (i + Z[i] < len && S[Z[i]] === S[i + Z[i]]) {
        Z[i]++;
      }
    }
    if (i + Z[i] - 1 > R) {
      L = i; R = i + Z[i] - 1;
    }
    if (i > m && Z[i] === m) {
      matches.push(i - m - 1);
    }
  }
  return { Z, matches };
}`,
};

export const Z_ALGO_CODE_LINE_COUNT =
  zAlgoSnippets.javascript.split("\n").length;
