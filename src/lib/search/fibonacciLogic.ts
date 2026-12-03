import { DPTableState, DSAnimationStep } from "../data-structures/types";

const MAX_FIB_N = 20;

function cloneTable(state: DPTableState): DPTableState {
  return {
    table: state.table.map((row) =>
      row.map((cell) => ({ value: cell.value, state: cell.state }))
    ),
    rowLabels: state.rowLabels ? [...state.rowLabels] : undefined,
    colLabels: state.colLabels ? [...state.colLabels] : undefined,
  };
}

export function* generateFibonacci(n: number): Generator<DSAnimationStep> {
  if (!Number.isSafeInteger(n) || n < 0 || n > MAX_FIB_N) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: n phải là số nguyên trong khoảng [0, ${MAX_FIB_N}].`,
    };
    return;
  }

  const dp: number[] = new Array<number>(n + 1).fill(0);
  const tableState: DPTableState = {
    table: [
      Array.from({ length: n + 1 }, () => ({
        value: "" as string | number,
        state: "DEFAULT" as const,
      })),
    ],
    colLabels: Array.from({ length: n + 1 }, (_, i) => `n=${i}`),
  };

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Khởi tạo mảng DP kích thước ${n + 1}`,
    codeLine: 2,
  };

  dp[0] = 0;
  tableState.table[0][0] = { value: 0, state: "SELECTED" };
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Cơ sở: F(0) = 0",
    codeLine: 3,
  };
  tableState.table[0][0].state = "DEFAULT";

  if (n > 0) {
    dp[1] = 1;
    tableState.table[0][1] = { value: 1, state: "SELECTED" };
    yield {
      arrayState: [],
      dpTableState: cloneTable(tableState),
      message: "Cơ sở: F(1) = 1",
      codeLine: 4,
    };
    tableState.table[0][1].state = "DEFAULT";
  }

  for (let i = 2; i <= n; i++) {
    tableState.table[0][i - 1].state = "COMPARE";
    tableState.table[0][i - 2].state = "COMPARE";
    tableState.table[0][i].state = "SELECTED";
    yield {
      arrayState: [],
      dpTableState: cloneTable(tableState),
      message: `Đang tính F(${i}) = F(${i - 1}) + F(${i - 2})`,
      codeLine: 5,
    };

    const val1 = dp[i - 1];
    const val2 = dp[i - 2];
    dp[i] = val1 + val2;
    tableState.table[0][i].value = dp[i];

    yield {
      arrayState: [],
      dpTableState: cloneTable(tableState),
      message: `F(${i}) = ${val1} + ${val2} = ${dp[i]}`,
      codeLine: 6,
    };

    tableState.table[0][i - 1].state = "DEFAULT";
    tableState.table[0][i - 2].state = "DEFAULT";
    tableState.table[0][i].state = "DEFAULT";
  }

  tableState.table[0][n].state = "FOUND";
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Hoàn thành! F(${n}) = ${dp[n]}`,
    codeLine: 8,
  };
}
