export const modPowSnippets = {
  javascript: `function modPow(base, exp, mod) {
  if (mod === 1) return 0n;
  const m = BigInt(mod);
  let result = 1n;
  let curBase = ((BigInt(base) % m) + m) % m;
  let e = exp;

  while (e > 0) {
    if ((e & 1) === 1) {
      result = (result * curBase) % m;
    }
    e = e >> 1;
    if (e > 0) {
      curBase = (curBase * curBase) % m;
    }
  }

  return result;
}`,
};

export const MOD_POW_CODE_LINE_COUNT =
  modPowSnippets.javascript.split("\n").length;
