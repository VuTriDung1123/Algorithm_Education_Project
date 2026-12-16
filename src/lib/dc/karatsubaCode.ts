export const karatsubaSnippets = {
  javascript: `function karatsuba(x, y) {
  if (x < 10n || y < 10n) {
    return x * y;
  }

  const n = Math.max(digits(x), digits(y));
  const m = Math.floor(n / 2);
  const base = 10n ** BigInt(m);

  const a = x / base, b = x % base;
  const c = y / base, d = y % base;

  const z0 = karatsuba(b, d);
  const z2 = karatsuba(a, c);
  const p  = karatsuba(a + b, c + d);

  const z1 = p - z2 - z0;
  return z2 * base * base + z1 * base + z0;
}`,
};

export const KARATSUBA_CODE_LINE_COUNT =
  karatsubaSnippets.javascript.split("\n").length;
