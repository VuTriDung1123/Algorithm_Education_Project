export const fractionalKnapsackCode = `function fractionalKnapsack(items, capacity):
  for each item in items:
    item.ratio = item.value / item.weight
  sort items by item.ratio descending
  remaining = capacity; totalValue = 0
  for each item in items:
    if remaining == 0:
      mark item as SKIPPED; continue
    if item.weight <= remaining:
      take 100% of item (fraction = 1.0)
      remaining -= item.weight; totalValue += item.value
    else:
      fraction = remaining / item.weight
      totalValue += item.value * fraction
      remaining = 0 // Túi đã đầy
  return totalValue`;

export const FRACTIONAL_KNAPSACK_CODE_LINES = fractionalKnapsackCode.split("\n");
