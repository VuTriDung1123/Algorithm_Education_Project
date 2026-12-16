export const gcdSnippets = {
  javascript: `function gcd(a, b) {
  if (a === 0 && b === 0) return 0;

  while (b !== 0) {
    const q = Math.floor(a / b);
    const r = a % b; // a = b * q + r
    a = b;
    b = r;
  }

  return a; // GCD(a0, b0)
}

function lcm(a, b, g) {
  return g === 0 ? 0 : (a / g) * b;
}`,
};

export const GCD_CODE_LINE_COUNT =
  gcdSnippets.javascript.split("\n").length;
