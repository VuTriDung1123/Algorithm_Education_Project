// src/lib/data-structures/bTreeCode.ts

export const bTreeSnippets = {
  INSERT: `function insert(root, key):
  if root == null:
    return new LeafNode([key])
  node = root, path = []
  while not node.isLeaf:
    i = findChildIndex(node.keys, key)
    if key already in node.keys: return DUPLICATE
    path.push((node, i))
    node = node.children[i]
  if key already in node.keys: return DUPLICATE
  insertSorted(node.keys, key)
  while node.keys.length > MAX_KEYS:
    node = splitNode(node, path.pop())
  return root`,

  SPLIT: `function splitNode(node, parentInfo):
  mid = floor(MAX_KEYS / 2)   // mid = 1 (m = 4)
  promotedKey = node.keys[mid]
  leftKeys  = node.keys[0 .. mid - 1]
  rightKeys = node.keys[mid + 1 .. end]
  rightNode = new Node(rightKeys, node.isLeaf)
  if not node.isLeaf:
    move node.children[mid + 1 .. end] to rightNode
  if parentInfo == null:
    root = new InternalNode([promotedKey], [node, rightNode])
    return root
  insert promotedKey & rightNode into parent at index
  return parent`,

  SEARCH: `function search(node, key):
  if node == null:
    return NOT_FOUND
  i = 0
  while i < node.keys.length and key > node.keys[i]:
    i = i + 1
  if i < node.keys.length and key == node.keys[i]:
    return FOUND(node, i)
  if node.isLeaf:
    return NOT_FOUND
  return search(node.children[i], key)`,
} as const;

export type BTreeCodeKey = keyof typeof bTreeSnippets;
