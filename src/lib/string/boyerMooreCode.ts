export const boyerMooreSnippets = {
  javascript: `function boyerMoore(text, pattern) {
  const n = text.length, m = pattern.length;
  const lastOcc = new Map();
  for (let i = 0; i < m; i++) {
    lastOcc.set(pattern[i], i);
  }

  const matches = [];
  let s = 0;
  while (s <= n - m) {
    let j = m - 1;
    while (j >= 0 && text[s + j] === pattern[j]) {
      j--;
    }
    if (j < 0) {
      matches.push(s);
      s += (s + m < n) ? m - (lastOcc.get(text[s + m]) ?? -1) : 1;
    } else {
      const badIdx = lastOcc.get(text[s + j]) ?? -1;
      const shift = Math.max(1, j - badIdx);
      s += shift;
    }
  }
  return matches;
}`,
};

export const BOYER_MOORE_CODE_LINES =
  boyerMooreSnippets.javascript.split("\n");

export const BOYER_MOORE_CODE_LINE_COUNT = BOYER_MOORE_CODE_LINES.length;
