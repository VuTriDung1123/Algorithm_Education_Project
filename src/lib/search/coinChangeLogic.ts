import {
  DPTableState,
  DSAnimationStep,
  DSAuxiliary,
} from "../data-structures/types";

export const MAX_COIN_CHANGE_AMOUNT = 20;
export const MAX_COIN_CHANGE_COINS = 8;
export const MAX_COIN_VALUE = 1000;

export interface CoinChangeStepAuxiliary extends DSAuxiliary {
  mode?: "minCoins" | "countWays";
  activeCoin?: number;
  currentAmount?: number;
  dependencyAmount?: number;
  prevWays?: number;
  addWays?: number;
  nextWays?: number;
  totalWays?: number;
  overflow?: boolean;
  isDone?: boolean;
}

export interface CoinChangeAnimationStep extends DSAnimationStep {
  auxiliary?: CoinChangeStepAuxiliary;
}

function cloneTable(state: DPTableState): DPTableState {
  return {
    table: state.table.map((row) =>
      row.map((cell) => ({ value: cell.value, state: cell.state }))
    ),
    rowLabels: state.rowLabels ? [...state.rowLabels] : undefined,
    colLabels: state.colLabels ? [...state.colLabels] : undefined,
  };
}

function validateCoinChangeInput(
  coins: number[],
  amount: number
): { uniqueCoins: number[]; error?: string } {
  if (
    !Number.isSafeInteger(amount) ||
    amount < 0 ||
    amount > MAX_COIN_CHANGE_AMOUNT
  ) {
    return {
      uniqueCoins: [],
      error: `Lỗi đầu vào: Số tiền mục tiêu phải là số nguyên trong khoảng [0, ${MAX_COIN_CHANGE_AMOUNT}].`,
    };
  }

  if (!Array.isArray(coins) || coins.length === 0) {
    return {
      uniqueCoins: [],
      error: `Lỗi đầu vào: Cần từ 1 đến ${MAX_COIN_CHANGE_COINS} mệnh giá xu nguyên dương.`,
    };
  }

  for (let idx = 0; idx < coins.length; idx++) {
    if (
      !Number.isSafeInteger(coins[idx]) ||
      coins[idx] < 1 ||
      coins[idx] > MAX_COIN_VALUE
    ) {
      return {
        uniqueCoins: [],
        error: `Lỗi đầu vào: Mệnh giá xu phải là số nguyên dương trong khoảng [1, ${MAX_COIN_VALUE}].`,
      };
    }
  }

  const uniqueCoins = Array.from(new Set(coins));
  if (uniqueCoins.length > MAX_COIN_CHANGE_COINS) {
    return {
      uniqueCoins: [],
      error: `Lỗi đầu vào: Tối đa ${MAX_COIN_CHANGE_COINS} mệnh giá xu khác nhau.`,
    };
  }

  return { uniqueCoins };
}

export function* generateCoinChange(
  coins: number[],
  amount: number
): Generator<CoinChangeAnimationStep> {
  const { uniqueCoins, error } = validateCoinChangeInput(coins, amount);
  if (error) {
    yield {
      arrayState: [],
      message: error,
      auxiliary: { mode: "minCoins" },
    };
    return;
  }

  const dp: number[] = new Array<number>(amount + 1).fill(Infinity);
  const chosenCoin: number[] = new Array<number>(amount + 1).fill(-1);

  const tableState: DPTableState = {
    table: [
      Array.from({ length: amount + 1 }, () => ({
        value: "∞" as string | number,
        state: "DEFAULT" as const,
      })),
    ],
    colLabels: Array.from({ length: amount + 1 }, (_, i) => `Amt=${i}`),
  };

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Khởi tạo bảng DP toàn ∞ (Các xu: [${uniqueCoins.join(", ")}])`,
    codeLine: 2,
    auxiliary: { mode: "minCoins" },
  };

  dp[0] = 0;
  tableState.table[0][0] = { value: 0, state: "SELECTED" };
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Cơ sở: DP[0] = 0 (cần 0 đồng xu cho số tiền 0)",
    codeLine: 3,
    auxiliary: { mode: "minCoins" },
  };
  tableState.table[0][0].state = "DEFAULT";

  for (let i = 1; i <= amount; i++) {
    tableState.table[0][i].state = "SELECTED";
    let triedAnyCoin = false;

    for (const coin of uniqueCoins) {
      if (i - coin >= 0) {
        triedAnyCoin = true;
        tableState.table[0][i - coin].state = "COMPARE";
        const prev = dp[i - coin];
        const prevLabel = prev === Infinity ? "∞" : `${prev}`;

        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Xét Amt=${i} với xu ${coin}: kiểm tra DP[${i - coin}] = ${prevLabel}`,
          codeLine: 7,
          auxiliary: {
            mode: "minCoins",
            activeCoin: coin,
            currentAmount: i,
            dependencyAmount: i - coin,
          },
        };

        if (prev !== Infinity && prev + 1 < dp[i]) {
          dp[i] = prev + 1;
          chosenCoin[i] = coin;
          tableState.table[0][i].value = dp[i];

          yield {
            arrayState: [],
            dpTableState: cloneTable(tableState),
            message: `Cập nhật DP[${i}] = DP[${i - coin}] + 1 = ${dp[i]} (dùng xu ${coin})`,
            codeLine: 8,
            auxiliary: {
              mode: "minCoins",
              activeCoin: coin,
              currentAmount: i,
              dependencyAmount: i - coin,
            },
          };
        }

        tableState.table[0][i - coin].state = "DEFAULT";
      }
    }

    if (!triedAnyCoin) {
      yield {
        arrayState: [],
        dpTableState: cloneTable(tableState),
        message: `Amt=${i}: không có đồng xu nào ≤ ${i}, giữ nguyên ∞`,
        codeLine: 5,
        auxiliary: { mode: "minCoins", currentAmount: i },
      };
    }

    tableState.table[0][i].state = "DEFAULT";
  }

  if (dp[amount] === Infinity) {
    tableState.table[0][amount].state = "DELETED";
    yield {
      arrayState: [],
      dpTableState: cloneTable(tableState),
      message: `Không thể đổi được số tiền ${amount} (Kết quả: -1)`,
      codeLine: 12,
      auxiliary: { mode: "minCoins", isDone: true },
    };
    return;
  }

  // Traceback optimal coin combination
  const usedCoins: number[] = [];
  let cur = amount;
  tableState.table[0][cur].state = "FOUND";
  while (cur > 0 && chosenCoin[cur] !== -1) {
    const c = chosenCoin[cur];
    usedCoins.push(c);
    cur -= c;
    tableState.table[0][cur].state = "FOUND";
  }

  const coinsDetail =
    usedCoins.length > 0 ? ` (Các xu: [${usedCoins.join(", ")}])` : "";
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Hoàn thành! Số xu tối thiểu = ${dp[amount]}${coinsDetail}`,
    codeLine: 12,
    auxiliary: { mode: "minCoins", isDone: true },
  };
}

export function* generateCoinChangeWays(
  coins: number[],
  amount: number
): Generator<CoinChangeAnimationStep> {
  const { uniqueCoins, error } = validateCoinChangeInput(coins, amount);
  if (error) {
    yield {
      arrayState: [],
      message: error,
      auxiliary: { mode: "countWays" },
    };
    return;
  }

  const dp: number[] = new Array<number>(amount + 1).fill(0);

  const tableState: DPTableState = {
    table: [
      Array.from({ length: amount + 1 }, () => ({
        value: 0 as string | number,
        state: "DEFAULT" as const,
      })),
    ],
    rowLabels: ["Số cách"],
    colLabels: Array.from({ length: amount + 1 }, (_, a) => `Amt=${a}`),
  };

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Khởi tạo bảng DP toàn 0 (Các xu: [${uniqueCoins.join(", ")}])`,
    codeLine: 2,
    auxiliary: { mode: "countWays", totalWays: 0 },
  };

  dp[0] = 1;
  tableState.table[0][0] = { value: 1, state: "SELECTED" };
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Cơ sở: DP[0] = 1 (có đúng 1 cách đổi số tiền 0: không chọn xu nào)",
    codeLine: 3,
    auxiliary: { mode: "countWays", totalWays: dp[amount] },
  };
  tableState.table[0][0].state = "DEFAULT";

  for (const coin of uniqueCoins) {
    if (coin > amount) {
      yield {
        arrayState: [],
        dpTableState: cloneTable(tableState),
        message: `Xét xu ${coin}: mệnh giá ${coin} > ${amount}, bỏ qua vòng trong.`,
        codeLine: 5,
        auxiliary: {
          mode: "countWays",
          activeCoin: coin,
          totalWays: dp[amount],
        },
      };
      continue;
    }

    yield {
      arrayState: [],
      dpTableState: cloneTable(tableState),
      message: `Vòng ngoài — Xét xu ${coin}: duyệt a = ${coin}..${amount} để đếm tổ hợp duy nhất.`,
      codeLine: 5,
      auxiliary: {
        mode: "countWays",
        activeCoin: coin,
        totalWays: dp[amount],
      },
    };

    for (let a = coin; a <= amount; a++) {
      const prevWays = dp[a];
      const addWays = dp[a - coin];

      tableState.table[0][a].state = "SELECTED";
      tableState.table[0][a - coin].state = "COMPARE";

      yield {
        arrayState: [],
        dpTableState: cloneTable(tableState),
        message: `Xu ${coin}, a = ${a}: lấy DP[${a - coin}] = ${addWays} cộng vào DP[${a}] = ${prevWays}`,
        codeLine: 6,
        auxiliary: {
          mode: "countWays",
          activeCoin: coin,
          currentAmount: a,
          dependencyAmount: a - coin,
          prevWays,
          addWays,
          totalWays: dp[amount],
        },
      };

      const nextWays = prevWays + addWays;
      if (!Number.isSafeInteger(nextWays)) {
        tableState.table[0][a].state = "DELETED";
        tableState.table[0][a - coin].state = "DEFAULT";
        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Tràn số nguyên an toàn tại DP[${a}] (vượt quá Number.MAX_SAFE_INTEGER). Dừng tính toán.`,
          codeLine: 7,
          auxiliary: {
            mode: "countWays",
            activeCoin: coin,
            currentAmount: a,
            overflow: true,
          },
        };
        return;
      }

      dp[a] = nextWays;
      tableState.table[0][a].value = nextWays;

      const updateMsg =
        addWays > 0
          ? `DP[${a}] += DP[${a - coin}] → ${prevWays} + ${addWays} = ${nextWays} cách`
          : `DP[${a - coin}] = 0 → DP[${a}] giữ nguyên = ${nextWays} cách`;

      yield {
        arrayState: [],
        dpTableState: cloneTable(tableState),
        message: updateMsg,
        codeLine: 7,
        auxiliary: {
          mode: "countWays",
          activeCoin: coin,
          currentAmount: a,
          dependencyAmount: a - coin,
          prevWays,
          addWays,
          nextWays,
          totalWays: dp[amount],
        },
      };

      tableState.table[0][a].state = "DEFAULT";
      tableState.table[0][a - coin].state = "DEFAULT";
    }
  }

  if (dp[amount] === 0) {
    tableState.table[0][amount].state = "DELETED";
    yield {
      arrayState: [],
      dpTableState: cloneTable(tableState),
      message: `Hoàn thành! Không có cách nào đổi được số tiền ${amount} (Tổng số cách: 0).`,
      codeLine: 10,
      auxiliary: { mode: "countWays", totalWays: 0, isDone: true },
    };
    return;
  }

  tableState.table[0][amount].state = "FOUND";
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Hoàn thành! Có tổng cộng ${dp[amount]} cách đổi (tổ hợp duy nhất) cho số tiền ${amount}.`,
    codeLine: 10,
    auxiliary: { mode: "countWays", totalWays: dp[amount], isDone: true },
  };
}
