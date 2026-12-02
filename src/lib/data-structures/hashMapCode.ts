export const hashMapSnippets = {
  PUT: `function put(key, value):
  index = ((key % MAX) + MAX) % MAX
  firstTombstone = -1
  for step = 0 to MAX - 1:
    if map[index] is EMPTY:
      break
    if map[index] is TOMBSTONE:
      if firstTombstone == -1: firstTombstone = index
    else if map[index].key == key:
      map[index].value = value
      return UPDATED
    index = (index + 1) % MAX
  target = firstTombstone != -1 ? firstTombstone : index
  if map[target] is OCCUPIED:
    return "Hash Map Full"
  map[target] = (key -> value)`,

  GET: `function get(key):
  index = ((key % MAX) + MAX) % MAX
  for step = 0 to MAX - 1:
    if map[index] is EMPTY:
      break
    if map[index] is not TOMBSTONE and map[index].key == key:
      return map[index].value
    index = (index + 1) % MAX
  return undefined`,

  REMOVE: `function remove(key):
  index = ((key % MAX) + MAX) % MAX
  for step = 0 to MAX - 1:
    if map[index] is EMPTY:
      break
    if map[index] is not TOMBSTONE and map[index].key == key:
      map[index] = TOMBSTONE
      return true
    index = (index + 1) % MAX
  return false`,
};
