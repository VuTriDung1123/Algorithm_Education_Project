export const jumpSearchSnippets = {
  javascript: `function jumpSearch(arr, target) {
  const n = arr.length;
  if (n === 0) return -1;
  const blockSize = Math.floor(Math.sqrt(n));
  let step = blockSize;
  let prev = 0;
  while (arr[Math.min(step, n) - 1] < target) {
    prev = step;
    step += blockSize;
    if (prev >= n) return -1;
  }
  while (prev < Math.min(step, n) && arr[prev] < target) {
    prev++;
  }
  if (prev < Math.min(step, n) && arr[prev] === target) return prev;
  return -1;
}`,
};
