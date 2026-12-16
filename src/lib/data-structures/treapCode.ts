export type TreapCodeContext = 'INSERT' | 'SEARCH' | 'DELETE';

export const treapSnippets: Record<TreapCodeContext, string> = {
  INSERT: `function treapInsert(root, key, prio):
  if root is null:
    return new Node(key, prio)
  if key == root.key:
    return root
  if key < root.key:
    root.left = treapInsert(root.left, key, prio)
    if root.left.prio > root.prio:
      root = rightRotate(root)
  else:
    root.right = treapInsert(root.right, key, prio)
    if root.right.prio > root.prio:
      root = leftRotate(root)
  return root`,

  SEARCH: `function treapSearch(root, key):
  curr = root
  while curr is not null:
    if key == curr.key:
      return curr
    if key < curr.key:
      curr = curr.left
    else:
      curr = curr.right
  return null`,

  DELETE: `function treapDelete(root, key):
  if root is null: return null
  if key < root.key:
    root.left = treapDelete(root.left, key)
  else if key > root.key:
    root.right = treapDelete(root.right, key)
  else:
    if root.left is null and root.right is null:
      return null
    if root.right is null or
       (root.left != null and root.left.prio >= root.right.prio):
      root = rightRotate(root)
      root.right = treapDelete(root.right, key)
    else:
      root = leftRotate(root)
      root.left = treapDelete(root.left, key)
  return root`,
};
