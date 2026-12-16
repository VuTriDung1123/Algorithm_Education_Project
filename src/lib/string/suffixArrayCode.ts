export const suffixArraySnippets = {
  build: `function buildSuffixArrayAndLCP(S) {
  const n = S.length;
  // Pha 1: Trích xuất tất cả hậu tố S[i..n-1]
  const sa = [];
  for (let i = 0; i < n; i++) {
    sa.push(i);
  }
  // Pha 2: Sắp xếp hậu tố theo thứ tự từ điển
  for (let i = 1; i < n; i++) {
    const key = sa[i];
    let pos = i;
    while (pos > 0 && S.slice(sa[pos - 1]) > S.slice(key)) {
      sa[pos] = sa[pos - 1];
      pos--;
    }
    sa[pos] = key;
  }
  // Pha 3: Tính mảng LCP bằng thuật toán Kasai O(n)
  const rank = new Array(n).fill(0);
  for (let k = 0; k < n; k++) rank[sa[k]] = k;
  const lcp = new Array(n).fill(0);
  let h = 0;
  for (let i = 0; i < n; i++) {
    const k = rank[i];
    if (k === 0) { h = 0; continue; }
    const prev = sa[k - 1];
    while (i + h < n && prev + h < n && S[i + h] === S[prev + h]) {
      h++;
    }
    lcp[k] = h;
    if (h > 0) h--;
  }
  return { sa, lcp };
}`,
  search: `function searchPatternOnSA(S, sa, P) {
  const n = sa.length, m = P.length;
  // 1. Cận dưới (Lower Bound): hậu tố đầu tiên >= P
  let lo = 0, hi = n - 1, left = n;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const sub = S.slice(sa[mid], sa[mid] + m);
    if (sub >= P) {
      left = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  if (left === n || S.slice(sa[left], sa[left] + m) !== P) {
    return [];
  }
  // 2. Cận trên (Upper Bound): hậu tố cuối cùng <= P
  lo = left; hi = n - 1;
  let right = left;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const sub = S.slice(sa[mid], sa[mid] + m);
    if (sub <= P) {
      right = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  // Thu thập toàn bộ vị trí khớp trong S
  return sa.slice(left, right + 1).sort((a, b) => a - b);
}`,
};

export const SUFFIX_BUILD_CODE_LINES = suffixArraySnippets.build.split("\n");
export const SUFFIX_BUILD_CODE_LINE_COUNT = SUFFIX_BUILD_CODE_LINES.length;

export const SUFFIX_SEARCH_CODE_LINES = suffixArraySnippets.search.split("\n");
export const SUFFIX_SEARCH_CODE_LINE_COUNT = SUFFIX_SEARCH_CODE_LINES.length;
