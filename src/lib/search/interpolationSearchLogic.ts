import { DSAnimationStep, SearchStateData } from "@/lib/data-structures/types";

export function* interpolationSearchLogic(
  arr: number[],
  target: number
): Generator<DSAnimationStep> {
  if (arr.length === 0 || !Number.isFinite(target)) {
    yield {
      arrayState: [],
      searchState: { array: [...arr], target, found: false },
      message:
        arr.length === 0
          ? `Mảng rỗng — không tìm thấy ${target}`
          : "Giá trị target không hợp lệ",
      codeLine: arr.length === 0 ? 2 : 14,
    };
    return;
  }

  let left = 0;
  let right = arr.length - 1;
  const searchState: SearchStateData = {
    array: [...arr],
    target,
    left,
    right,
  };
  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Interpolation Search: Khởi tạo left = ${left}, right = ${right}`,
    codeLine: 3,
  };

  while (left <= right && target >= arr[left] && target <= arr[right]) {
    searchState.left = left;
    searchState.right = right;
    searchState.mid = undefined;
    searchState.current = undefined;

    if (arr[left] === arr[right]) {
      if (arr[left] === target) {
        searchState.mid = left;
        searchState.current = left;
        searchState.found = true;
        searchState.foundIndex = left;
        yield {
          arrayState: [],
          searchState: { ...searchState },
          message: `arr[${left}] === arr[${right}] === ${target}. Tìm thấy tại vị trí ${left}!`,
          codeLine: 6,
        };
        return;
      }
      break;
    }

    const rawPos =
      left +
      Math.floor(
        ((target - arr[left]) * (right - left)) / (arr[right] - arr[left])
      );
    if (!Number.isFinite(rawPos)) {
      break;
    }

    const pos = Math.max(left, Math.min(right, rawPos));
    searchState.mid = pos;
    searchState.current = pos;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `Dự đoán vị trí (pos) = ${pos}, arr[${pos}] = ${arr[pos]}`,
      codeLine: 9,
    };

    if (arr[pos] === target) {
      searchState.found = true;
      searchState.foundIndex = pos;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `Tìm thấy ${target} tại vị trí ${pos}!`,
        codeLine: 10,
      };
      return;
    }

    if (arr[pos] < target) {
      left = pos + 1;
      searchState.left = left;
      searchState.right = right;
      searchState.mid = undefined;
      searchState.current = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `${arr[pos]} < ${target}, tìm bên phải (left = ${left})`,
        codeLine: 11,
      };
    } else {
      right = pos - 1;
      searchState.left = left;
      searchState.right = right;
      searchState.mid = undefined;
      searchState.current = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `${arr[pos]} > ${target}, tìm bên trái (right = ${right})`,
        codeLine: 12,
      };
    }
  }

  searchState.found = false;
  searchState.left = undefined;
  searchState.right = undefined;
  searchState.mid = undefined;
  searchState.current = undefined;
  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Không tìm thấy ${target}`,
    codeLine: 14,
  };
}
