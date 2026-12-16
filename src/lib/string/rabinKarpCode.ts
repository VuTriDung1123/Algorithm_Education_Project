export const rabinKarpSnippets = {
  javascript: `function rabinKarp(T, P, base = 256, Q = 101) {
  const n = T.length, m = P.length, matches = [];
  if (m > n) return matches;
  let hPow = 1, pHash = 0, wHash = 0;
  for (let k = 0; k < m - 1; k++)
    hPow = (hPow * base) % Q;
  for (let k = 0; k < m; k++) {
    pHash = (pHash * base + code(P[k])) % Q;
    wHash = (wHash * base + code(T[k])) % Q;
  }
  for (let s = 0; s <= n - m; s++) {
    if (wHash === pHash) {
      let ok = true;
      for (let k = 0; k < m; k++) {
        if (T[s + k] !== P[k]) { ok = false; break; }
      }
      if (ok) matches.push(s);
    }
    if (s < n - m) {
      const rem = ((wHash - code(T[s]) * hPow) % Q + Q) % Q;
      wHash = (rem * base + code(T[s + m])) % Q;
    }
  }
  return matches;
}`,
};

export const RABIN_KARP_CODE_LINE_COUNT =
  rabinKarpSnippets.javascript.split("\n").length;
