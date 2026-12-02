export const hashTableSnippets = {
  INSERT: `function insert(key, value):
  index = ((key % MAX) + MAX) % MAX
  firstTombstone = -1
  for step = 0 to MAX - 1:
    if table[index] is EMPTY:
      break
    if table[index] is TOMBSTONE:
      if firstTombstone == -1: firstTombstone = index
    else if table[index].key == key:
      table[index].value = value
      return
    index = (index + 1) % MAX
  target = firstTombstone != -1 ? firstTombstone : index
  if table[target] is OCCUPIED:
    return "Hash Table Full"
  table[target] = (key, value)`,

  SEARCH: `function search(key):
  index = ((key % MAX) + MAX) % MAX
  for step = 0 to MAX - 1:
    if table[index] is EMPTY:
      break
    if table[index] is not TOMBSTONE and table[index].key == key:
      return table[index].value
    index = (index + 1) % MAX
  return null`,

  DELETE: `function delete(key):
  index = ((key % MAX) + MAX) % MAX
  for step = 0 to MAX - 1:
    if table[index] is EMPTY:
      break
    if table[index] is not TOMBSTONE and table[index].key == key:
      table[index] = TOMBSTONE
      return true
    index = (index + 1) % MAX
  return false`,
};
