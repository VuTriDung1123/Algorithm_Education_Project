export const interpolationSearchSnippets = {
  javascript: `function interpolationSearch(arr, target) {
  if (arr.length === 0) return -1;
  let left = 0, right = arr.length - 1;
  while (left <= right && target >= arr[left] && target <= arr[right]) {
    if (arr[left] === arr[right]) {
      return arr[left] === target ? left : -1;
    }
    const rawPos = left + Math.floor(((target - arr[left]) * (right - left)) / (arr[right] - arr[left]));
    const pos = Math.max(left, Math.min(right, rawPos));
    if (arr[pos] === target) return pos;
    if (arr[pos] < target) left = pos + 1;
    else right = pos - 1;
  }
  return -1;
}`,
};
