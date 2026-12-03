import { DPTableState, DSAnimationStep } from "../data-structures/types";

const MIN_DIMS_LEN = 2;
const MAX_DIMS_LEN = 8;
const MIN_DIM = 1;
const MAX_DIM = 100;

function cloneTable(state: DPTableState): DPTableState {
  return {
    table: state.table.map((row) =>
      row.map((cell) => ({ value: cell.value, state: cell.state }))
    ),
    rowLabels: state.rowLabels ? [...state.rowLabels] : undefined,
    colLabels: state.colLabels ? [...state.colLabels] : undefined,
  };
}

function buildParenthesization(
  split: number[][],
  i: number,
  j: number
): string {
  if (i === j) return `M${i + 1}`;
  const k = split[i][j];
  return `(${buildParenthesization(split, i, k)} × ${buildParenthesization(split, k + 1, j)})`;
}

function markOptimalSubproblems(
  tableState: DPTableState,
  split: number[][],
  i: number,
  j: number
): void {
  tableState.table[i][j].state = "FOUND";
  if (i < j) {
    const k = split[i][j];
    markOptimalSubproblems(tableState, split, i, k);
    markOptimalSubproblems(tableState, split, k + 1, j);
  }
}

export function* generateMcm(p: number[]): Generator<DSAnimationStep> {
  if (
    !Array.isArray(p) ||
    p.length < MIN_DIMS_LEN ||
    p.length > MAX_DIMS_LEN
  ) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Mảng kích thước p phải có từ ${MIN_DIMS_LEN} đến ${MAX_DIMS_LEN} phần tử (tương ứng 1 đến ${MAX_DIMS_LEN - 1} ma trận).`,
    };
    return;
  }

  for (let idx = 0; idx < p.length; idx++) {
    if (!Number.isSafeInteger(p[idx]) || p[idx] < MIN_DIM || p[idx] > MAX_DIM) {
      yield {
        arrayState: [],
        message: `Lỗi đầu vào: Kích thước p[${idx}] phải là số nguyên dương trong khoảng [${MIN_DIM}, ${MAX_DIM}].`,
      };
      return;
    }
  }

  const n = p.length - 1;
  const dp: number[][] = Array.from({ length: n }, () =>
    Array<number>(n).fill(0)
  );
  const split: number[][] = Array.from({ length: n }, () =>
    Array<number>(n).fill(0)
  );

  const tableState: DPTableState = {
    table: Array.from({ length: n }, () =>
      Array.from({ length: n }, () => ({
        value: "" as string | number,
        state: "DEFAULT" as const,
      }))
    ),
    rowLabels: Array.from({ length: n }, (_, i) => `M${i + 1}(${p[i]}×${p[i + 1]})`),
    colLabels: Array.from({ length: n }, (_, i) => `M${i + 1}`),
  };

  for (let i = 0; i < n; i++) {
    tableState.table[i][i] = { value: 0, state: "DEFAULT" };
  }

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Khởi tạo đường chéo chính = 0 (nhân 1 ma trận tốn 0 phép toán)",
    codeLine: 3,
  };

  for (let len = 2; len <= n; len++) {
    for (let i = 0; i < n - len + 1; i++) {
      const j = i + len - 1;
      dp[i][j] = Infinity;
      tableState.table[i][j].value = "∞";
      tableState.table[i][j].state = "SELECTED";

      yield {
        arrayState: [],
        dpTableState: cloneTable(tableState),
        message: `Đang xét chuỗi M${i + 1}..M${j + 1} (độ dài L=${len}), đặt m[${i}][${j}] = ∞`,
        codeLine: 8,
      };

      for (let k = i; k < j; k++) {
        tableState.table[i][k].state = "COMPARE";
        tableState.table[k + 1][j].state = "COMPARE";

        const multCost = p[i] * p[k + 1] * p[j + 1];
        const q = dp[i][k] + dp[k + 1][j] + multCost;

        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Thử cắt tại k=${k + 1}: ${dp[i][k]} + ${dp[k + 1][j]} + (${p[i]}×${p[k + 1]}×${p[j + 1]}) = ${q}`,
          codeLine: 10,
        };

        if (q < dp[i][j]) {
          dp[i][j] = q;
          split[i][j] = k;
          tableState.table[i][j].value = q;

          yield {
            arrayState: [],
            dpTableState: cloneTable(tableState),
            message: `Cập nhật tối ưu m[${i}][${j}] = ${q} (cắt sau M${k + 1})`,
            codeLine: 11,
          };
        }

        tableState.table[i][k].state = "DEFAULT";
        tableState.table[k + 1][j].state = "DEFAULT";
      }

      tableState.table[i][j].state = "DEFAULT";
    }
  }

  markOptimalSubproblems(tableState, split, 0, n - 1);
  const expr = buildParenthesization(split, 0, n - 1);

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Hoàn thành! Số phép nhân tối thiểu = ${dp[0][n - 1]} (Cách nhóm: ${expr})`,
    codeLine: 15,
  };
}
