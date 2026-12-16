// src/lib/data-structures/bPlusTreeCode.ts

export const bPlusTreeSnippets = {
  INSERT: `function insert(root, key):
  if root == null:
    return new LeafNode([key], next = null)
  node = root, path = []
  while not node.isLeaf:
    i = firstIndexWhere(key < node.keys[i])
    path.push((node, i))
    node = node.children[i]
  if key in node.keys: return DUPLICATE
  insertSorted(node.keys, key)
  if node.keys.length > MAX_KEYS:
    mid = ceil(node.keys.length / 2)
    rightLeaf = new LeafNode(node.keys[mid..], next = node.next)
    node.keys = node.keys[0..mid - 1]; node.next = rightLeaf
    promoteKey = rightLeaf.keys[0]   // COPY up to parent
    propagateSplitUp(path, promoteKey, node, rightLeaf)
  return root`,

  SEARCH: `function search(root, key):
  if root == null:
    return NOT_FOUND
  node = root
  while not node.isLeaf:
    i = 0
    while i < node.keys.length and key >= node.keys[i]:
      i = i + 1
    node = node.children[i]
  for j = 0 to node.keys.length - 1:
    if node.keys[j] == key:
      return FOUND(node, j)
  return NOT_FOUND`,

  RANGE_QUERY: `function rangeQuery(root, L, R):
  if root == null or L > R: return []
  node = root
  while not node.isLeaf:
    i = firstIndexWhere(L < node.keys[i])
    node = node.children[i]
  result = []
  while node != null:
    for key in node.keys:
      if key > R: return result
      if key >= L: result.push(key)
    node = node.next   // walk horizontal leaf chain
  return result`,
} as const;

export type BPlusTreeCodeKey = keyof typeof bPlusTreeSnippets;
