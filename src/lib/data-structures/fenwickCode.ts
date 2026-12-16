export const fenwickSnippets = {
  BUILD: `function build(A, n):
  BIT[1..n] = 0
  for i = 1 to n:
    BIT[i] += A[i]
    parent = i + (i & -i)
    if parent <= n:
      BIT[parent] += BIT[i]`,

  UPDATE: `function pointAdd(idx, delta):
  A[idx] += delta
  i = idx
  while i <= n:
    BIT[i] += delta
    i += i & -i // Cộng LSB để nhảy lên nút cha`,

  PREFIX_SUM: `function prefixSum(idx):
  sum = 0
  i = idx
  while i > 0:
    sum += BIT[i]
    i -= i & -i // Trừ LSB để nhảy về đoạn trước`,

  RANGE_SUM: `function rangeSum(L, R):
  sumR = prefixSum(R)
  if L == 1:
    return sumR
  sumLMinus1 = prefixSum(L - 1)
  return sumR - sumLMinus1`,
} as const;

export type FenwickCodeKey = keyof typeof fenwickSnippets;
