export const hashSetSnippets = {
  ADD: `function add(val):
  index = ((val % MAX) + MAX) % MAX
  firstTombstone = -1
  for step = 0 to MAX - 1:
    if set[index] is EMPTY:
      break
    if set[index] is TOMBSTONE:
      if firstTombstone == -1: firstTombstone = index
    else if set[index] == val:
      return false // Duplicate ignored
    index = (index + 1) % MAX
  target = firstTombstone != -1 ? firstTombstone : index
  if set[target] is OCCUPIED:
    return "Hash Set Full"
  set[target] = val
  return true`,

  CONTAINS: `function contains(val):
  index = ((val % MAX) + MAX) % MAX
  for step = 0 to MAX - 1:
    if set[index] is EMPTY:
      break
    if set[index] is not TOMBSTONE and set[index] == val:
      return true
    index = (index + 1) % MAX
  return false`,

  REMOVE: `function remove(val):
  index = ((val % MAX) + MAX) % MAX
  for step = 0 to MAX - 1:
    if set[index] is EMPTY:
      break
    if set[index] is not TOMBSTONE and set[index] == val:
      set[index] = TOMBSTONE
      return true
    index = (index + 1) % MAX
  return false`,
};
