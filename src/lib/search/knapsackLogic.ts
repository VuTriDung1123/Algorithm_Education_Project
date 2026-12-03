import { DPTableState, DSAnimationStep } from "../data-structures/types";

const MAX_ITEMS = 8;
const MAX_CAPACITY = 15;
const MAX_WEIGHT = 999;
const MIN_VALUE = -999;
const MAX_VALUE = 999;

function cloneTable(state: DPTableState): DPTableState {
  return {
    table: state.table.map((row) =>
      row.map((cell) => ({ value: cell.value, state: cell.state }))
    ),
    rowLabels: state.rowLabels ? [...state.rowLabels] : undefined,
    colLabels: state.colLabels ? [...state.colLabels] : undefined,
  };
}

export function* generateKnapsack(
  weights: number[],
  values: number[],
  capacity: number
): Generator<DSAnimationStep> {
  if (!Array.isArray(weights) || !Array.isArray(values)) {
    yield {
      arrayState: [],
      message: "Lỗi đầu vào: Danh sách khối lượng và giá trị không hợp lệ.",
    };
    return;
  }

  if (weights.length !== values.length) {
    yield {
      arrayState: [],
      message:
        "Lỗi đầu vào: Số lượng khối lượng và số lượng giá trị phải bằng nhau.",
    };
    return;
  }

  const n = weights.length;
  if (n < 1 || n > MAX_ITEMS) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Số lượng vật phẩm phải trong khoảng [1, ${MAX_ITEMS}].`,
    };
    return;
  }

  if (
    !Number.isSafeInteger(capacity) ||
    capacity < 0 ||
    capacity > MAX_CAPACITY
  ) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Sức chứa túi phải là số nguyên trong khoảng [0, ${MAX_CAPACITY}].`,
    };
    return;
  }

  for (let i = 0; i < n; i++) {
    if (
      !Number.isSafeInteger(weights[i]) ||
      weights[i] < 0 ||
      weights[i] > MAX_WEIGHT
    ) {
      yield {
        arrayState: [],
        message: `Lỗi đầu vào: Khối lượng vật phẩm ${i + 1} phải là số nguyên không âm trong khoảng [0, ${MAX_WEIGHT}].`,
      };
      return;
    }
    if (
      !Number.isSafeInteger(values[i]) ||
      values[i] < MIN_VALUE ||
      values[i] > MAX_VALUE
    ) {
      yield {
        arrayState: [],
        message: `Lỗi đầu vào: Giá trị vật phẩm ${i + 1} phải là số nguyên trong khoảng [${MIN_VALUE}, ${MAX_VALUE}].`,
      };
      return;
    }
  }

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array<number>(capacity + 1).fill(0)
  );
  const take: boolean[][] = Array.from({ length: n + 1 }, () =>
    Array<boolean>(capacity + 1).fill(false)
  );

  const tableState: DPTableState = {
    table: Array.from({ length: n + 1 }, () =>
      Array.from({ length: capacity + 1 }, () => ({
        value: "" as string | number,
        state: "DEFAULT" as const,
      }))
    ),
    rowLabels: [
      "Item 0",
      ...weights.map((w, idx) => `I${idx + 1}(w${w},v${values[idx]})`),
    ],
    colLabels: Array.from({ length: capacity + 1 }, (_, w) => `W=${w}`),
  };

  for (let w = 0; w <= capacity; w++) {
    tableState.table[0][w] = { value: 0, state: "DEFAULT" };
  }

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Khởi tạo bảng Knapsack DP (hàng 0 = 0)",
    codeLine: 3,
  };

  for (let i = 1; i <= n; i++) {
    const wi = weights[i - 1];
    const vi = values[i - 1];

    for (let w = 0; w <= capacity; w++) {
      tableState.table[i][w].state = "SELECTED";

      if (wi <= w) {
        const valWithout = dp[i - 1][w];
        const valWith = dp[i - 1][w - wi] + vi;

        tableState.table[i - 1][w].state = "COMPARE";
        tableState.table[i - 1][w - wi].state = "COMPARE";

        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Xét I${i} (w=${wi}, v=${vi}) tại W=${w}: So sánh Không chọn (${valWithout}) vs Chọn (${valWith})`,
          codeLine: 7,
        };

        if (valWith > valWithout) {
          dp[i][w] = valWith;
          take[i][w] = true;
        } else {
          dp[i][w] = valWithout;
          take[i][w] = false;
        }
        tableState.table[i][w].value = dp[i][w];

        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `DP[${i}][${w}] = max(${valWithout}, ${valWith}) = ${dp[i][w]}`,
          codeLine: 8,
        };

        tableState.table[i - 1][w].state = "DEFAULT";
        tableState.table[i - 1][w - wi].state = "DEFAULT";
      } else {
        const valWithout = dp[i - 1][w];
        dp[i][w] = valWithout;
        tableState.table[i - 1][w].state = "COMPARE";
        tableState.table[i][w].value = valWithout;

        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Khối lượng I${i} (${wi}) > W=${w}, không thể chọn → DP[${i}][${w}] = ${valWithout}`,
          codeLine: 13,
        };

        tableState.table[i - 1][w].state = "DEFAULT";
      }

      tableState.table[i][w].state = "DEFAULT";
    }
  }

  // Traceback optimal item selection path
  const chosenItems: string[] = [];
  let ti = n;
  let tw = capacity;
  tableState.table[ti][tw].state = "FOUND";
  while (ti > 0) {
    if (take[ti][tw]) {
      chosenItems.push(`I${ti}`);
      tw -= weights[ti - 1];
    }
    ti--;
    tableState.table[ti][tw].state = "FOUND";
  }
  chosenItems.reverse();

  const chosenDesc =
    chosenItems.length > 0
      ? ` (Chọn: ${chosenItems.join(", ")})`
      : " (Không chọn vật phẩm nào)";

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Hoàn thành! Giá trị tối đa = ${dp[n][capacity]}${chosenDesc}`,
    codeLine: 17,
  };
}
