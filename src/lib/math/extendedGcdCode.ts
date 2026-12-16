export const extendedGcdSnippets = {
  javascript: `function extendedGcd(a, b) {
  let oldR = a, r = b;
  let oldX = 1, x = 0;
  let oldY = 0, y = 1;

  while (r !== 0) {
    const q = Math.floor(oldR / r);
    [oldR, r] = [r, oldR - q * r];
    [oldX, x] = [x, oldX - q * x];
    [oldY, y] = [y, oldY - q * y];
  }

  const inv = oldR === 1 ? ((oldX % b) + b) % b : null;
  return { gcd: oldR, x: oldX, y: oldY, modInverse: inv };
}`,
};

export const EXTENDED_GCD_CODE_LINE_COUNT =
  extendedGcdSnippets.javascript.split("\n").length;
