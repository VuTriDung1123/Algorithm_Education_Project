export type RBTCodeContext = 'INSERT' | 'FIXUP' | 'SEARCH';

export const rbtSnippets: Record<RBTCodeContext, string> = {
  INSERT: `function rbInsert(root, value):
  z = new Node(value, color = RED)
  if root is null:
    z.color = BLACK
    return z
  curr = root, parent = null
  while curr is not null:
    parent = curr
    if value == curr.value: return root
    if value < curr.value: curr = curr.left
    else: curr = curr.right
  if value < parent.value: parent.left = z
  else: parent.right = z
  root = rbInsertFixup(root, z)
  return root`,

  FIXUP: `function rbInsertFixup(root, z):
  while z != root and z.parent.color == RED:
    p = z.parent, g = p.parent
    if p == g.left:
      u = g.right
      if color(u) == RED:                 // Case 1: Chú Đỏ
        p.color = u.color = BLACK
        g.color = RED; z = g
      else:
        if z == p.right:                  // Case 2: Tam giác LR
          z = p; root = leftRotate(root, z)
        z.parent.color = BLACK            // Case 3: Đường thẳng LL
        g.color = RED; root = rightRotate(root, g)
    else:
      u = g.left
      if color(u) == RED:                 // Case 1: Chú Đỏ
        p.color = u.color = BLACK
        g.color = RED; z = g
      else:
        if z == p.left:                   // Case 2: Tam giác RL
          z = p; root = rightRotate(root, z)
        z.parent.color = BLACK            // Case 3: Đường thẳng RR
        g.color = RED; root = leftRotate(root, g)
  root.color = BLACK
  return root`,

  SEARCH: `function rbSearch(root, value):
  curr = root
  while curr is not null:
    if value == curr.value:
      return curr
    if value < curr.value:
      curr = curr.left
    else:
      curr = curr.right
  return null`,
};
