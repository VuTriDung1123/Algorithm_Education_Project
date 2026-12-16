export type SplayCodeContext = 'INSERT' | 'SPLAY' | 'SEARCH' | 'DELETE';

export const splaySnippets: Record<SplayCodeContext, string> = {
  INSERT: `function splayInsert(root, value):
  if root is null:
    return new Node(value)
  curr = root, parent = null
  while curr is not null:
    parent = curr
    if value == curr.value:
      return splay(root, curr)
    if value < curr.value: curr = curr.left
    else: curr = curr.right
  z = new Node(value)
  if value < parent.value: parent.left = z
  else: parent.right = z
  return splay(root, z)`,

  SPLAY: `function splay(root, x):
  while x != root:
    p = x.parent, g = p.parent
    if g is null:                          // Zig
      if x == p.left: root = rightRotate(root, p)
      else:           root = leftRotate(root, p)
    else if x == p.left and p == g.left:   // Zig-Zig (LL)
      root = rightRotate(root, g)
      root = rightRotate(root, p)
    else if x == p.right and p == g.right: // Zig-Zig (RR)
      root = leftRotate(root, g)
      root = leftRotate(root, p)
    else if x == p.right and p == g.left:  // Zig-Zag (LR)
      root = leftRotate(root, p)
      root = rightRotate(root, g)
    else:                                  // Zig-Zag (RL)
      root = rightRotate(root, p)
      root = leftRotate(root, g)
  return x`,

  SEARCH: `function splaySearch(root, value):
  if root is null: return null
  curr = root, last = root
  while curr is not null:
    last = curr
    if value == curr.value:
      return splay(root, curr)
    if value < curr.value: curr = curr.left
    else: curr = curr.right
  // Không tìm thấy: splay nút cuối cùng vừa thăm
  return splay(root, last)`,

  DELETE: `function splayDelete(root, value):
  if root is null: return null
  curr = findOrLast(root, value)
  root = splay(root, curr)
  if root.value != value:
    return root
  L = root.left
  R = root.right
  delete root
  if L is null: return R
  if R is null: return L
  maxLeft = findMax(L)
  L = splay(L, maxLeft)
  L.right = R
  return L`,
};
