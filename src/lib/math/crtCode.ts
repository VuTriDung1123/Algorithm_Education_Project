export const crtSnippets = {
  javascript: `function chineseRemainderTheorem(a, m) {
  const k = m.length;
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      if (gcd(m[i], m[j]) !== 1) return null; // Không nguyên tố cùng nhau
    }
  }

  let M = 1n;
  for (const mi of m) M *= BigInt(mi);

  let sum = 0n;
  for (let i = 0; i < k; i++) {
    const mi = BigInt(m[i]);
    const Mi = M / mi;
    const yi = modInverse(Mi, mi); // Mi * yi ≡ 1 (mod mi)
    const ai = ((BigInt(a[i]) % mi) + mi) % mi;
    sum = (sum + ai * Mi * yi) % M;
  }

  return { x: sum, M };
}`,
};

export const CRT_CODE_LINE_COUNT = crtSnippets.javascript.split("\n").length;
