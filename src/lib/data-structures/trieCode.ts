export const trieSnippets = {
    INSERT: `function insert(word):
  node = root
  for char in word:
    if char not in node.children:
      node.children[char] = new Node()
    node = node.children[char]
  node.isEndOfWord = true`,

    SEARCH: `function search(word):
  if root is null: return false
  node = root
  for char in word:
    if char not in node.children:
      return false
    node = node.children[char]
  return node.isEndOfWord`,

    STARTS_WITH: `function startsWith(prefix):
  if root is null: return false
  node = root
  for char in prefix:
    if char not in node.children:
      return false
    node = node.children[char]
  return true`,

    DELETE: `function delete(word):
  if root is null: return false
  node = root, path = [root]
  for char in word:
    if char not in node.children:
      return false
    node = node.children[char]; path.push(node)
  if not node.isEndOfWord: return false
  node.isEndOfWord = false
  while path.length > 1:
    curr = path.pop(), parent = path.top()
    if curr.isEndOfWord or curr.children not empty:
      break
    delete parent.children[curr.char]
  return true`
};
