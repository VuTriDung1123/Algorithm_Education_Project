export const kmpSnippets = {
  javascript: `function buildLPS(P) {
  const lps = Array(P.length).fill(0);
  let len = 0, i = 1;
  while (i < P.length) {
    if (P[i] === P[len]) {
      lps[i] = ++len; i++;
    } else if (len > 0) {
      len = lps[len - 1];
    } else {
      lps[i] = 0; i++;
    }
  }
  return lps;
}
function kmpSearch(T, P) {
  const lps = buildLPS(P), matches = [];
  let i = 0, j = 0;
  while (i < T.length) {
    if (T[i] === P[j]) {
      i++; j++;
      if (j === P.length) {
        matches.push(i - j);
        j = lps[j - 1];
      }
    } else if (j > 0) {
      j = lps[j - 1];
    } else {
      i++;
    }
  }
  return matches;
}`,
};

export const KMP_CODE_LINE_COUNT =
  kmpSnippets.javascript.split("\n").length;
