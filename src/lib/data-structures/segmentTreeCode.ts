export const segmentTreeSnippets = {
  BUILD: `function build(node, l, r):
  if l == r:
    tree[node] = arr[l]
    return
  mid = floor((l + r) / 2)
  build(2 * node, l, mid)
  build(2 * node + 1, mid + 1, r)
  tree[node] = tree[2 * node] + tree[2 * node + 1]`,

  QUERY: `function query(node, l, r, ql, qr):
  if r < ql or l > qr:
    return 0 // Không giao (No overlap)
  if ql <= l and r <= qr:
    return tree[node] // Bao phủ hoàn toàn (Total overlap)
  mid = floor((l + r) / 2)
  leftSum = query(2 * node, l, mid, ql, qr)
  rightSum = query(2 * node + 1, mid + 1, r, ql, qr)
  return leftSum + rightSum // Giao một phần (Partial overlap)`,

  UPDATE: `function update(node, l, r, idx, newVal):
  if l == r:
    arr[idx] = newVal
    tree[node] = newVal
    return
  mid = floor((l + r) / 2)
  if idx <= mid:
    update(2 * node, l, mid, idx, newVal)
  else:
    update(2 * node + 1, mid + 1, r, idx, newVal)
  tree[node] = tree[2 * node] + tree[2 * node + 1]`,
} as const;

export type SegmentTreeCodeKey = keyof typeof segmentTreeSnippets;
