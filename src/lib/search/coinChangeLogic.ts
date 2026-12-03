import { DPTableState, DSAnimationStep } from "../data-structures/types";

const MAX_AMOUNT = 20;
const MAX_COINS = 8;
const MAX_COIN_VALUE = 1000;

function cloneTable(state: DPTableState): DPTableState {
  return {
    table: state.table.map((row) =>
      row.map((cell) => ({ value: cell.value, state: cell.state }))
    ),
    rowLabels: state.rowLabels ? [...state.rowLabels] : undefined,
    colLabels: state.colLabels ? [...state.colLabels] : undefined,
  };
}

export function* generateCoinChange(
  coins: number[],
  amount: number
): Generator<DSAnimationStep> {
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > MAX_AMOUNT) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Số tiền mục tiêu phải là số nguyên trong khoảng [0, ${MAX_AMOUNT}].`,
    };
    return;
  }

  if (!Array.isArray(coins) || coins.length === 0) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Cần từ 1 đến ${MAX_COINS} mệnh giá xu nguyên dương.`,
    };
    return;
  }

  for (let idx = 0; idx < coins.length; idx++) {
    if (
      !Number.isSafeInteger(coins[idx]) ||
      coins[idx] < 1 ||
      coins[idx] > MAX_COIN_VALUE
    ) {
      yield {
        arrayState: [],
        message: `Lỗi đầu vào: Mệnh giá xu phải là số nguyên dương trong khoảng [1, ${MAX_COIN_VALUE}].`,
      };
      return;
    }
  }

  const uniqueCoins = Array.from(new Set(coins));
  if (uniqueCoins.length > MAX_COINS) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Tối đa ${MAX_COINS} mệnh giá xu khác nhau.`,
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
  };

  dp[0] = 0;
  tableState.table[0][0] = { value: 0, state: "SELECTED" };
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Cơ sở: DP[0] = 0 (cần 0 đồng xu cho số tiền 0)",
    codeLine: 3,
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
  };
}
