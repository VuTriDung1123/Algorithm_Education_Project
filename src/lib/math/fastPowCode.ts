export const fastPowSnippets = {
  javascript: `function fastPow(base, exp) {
  let result = 1n;
  let curBase = BigInt(base);
  let e = exp;

  while (e > 0) {
    if ((e & 1) === 1) {
      result = result * curBase;
    }
    e = e >> 1;
    if (e > 0) {
      curBase = curBase * curBase;
    }
  }

  return result;
}`,
};

export const FAST_POW_CODE_LINE_COUNT =
  fastPowSnippets.javascript.split("\n").length;
