export const bloomFilterSnippets = {
  INSERT: `function add(item):
  i1 = h1(item) % M
  i2 = h2(item) % M
  i3 = h3(item) % M
  for idx in [i1, i2, i3]:
    bitArray[idx] = 1
  return`,

  CHECK: `function mightContain(item):
  i1 = h1(item) % M
  i2 = h2(item) % M
  i3 = h3(item) % M
  for idx in [i1, i2, i3]:
    if bitArray[idx] == 0:
      return DEFINITELY_NOT
  return POSSIBLY_PRESENT`,
};
