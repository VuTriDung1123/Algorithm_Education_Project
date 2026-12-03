import { DSAnimationStep, SearchStateData } from "@/lib/data-structures/types";

export function* linearSearchLogic(
  arr: number[],
  target: number
): Generator<DSAnimationStep> {
  const searchState: SearchStateData = { array: [...arr], target };

  if (!Number.isFinite(target)) {
    searchState.found = false;
    searchState.current = undefined;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: "Giá trị target không hợp lệ",
      codeLine: 5,
    };
    return;
  }

  if (arr.length === 0) {
    searchState.found = false;
    searchState.current = undefined;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `Mảng rỗng — không tìm thấy ${target}`,
      codeLine: 5,
    };
    return;
  }

  for (let i = 0; i < arr.length; i++) {
    searchState.current = i;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `Kiểm tra arr[${i}] = ${arr[i]}`,
      codeLine: 3,
    };
    if (arr[i] === target) {
      searchState.found = true;
      searchState.foundIndex = i;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `Tìm thấy ${target} tại vị trí ${i}!`,
        codeLine: 3,
      };
      return;
    }
  }

  searchState.found = false;
  searchState.current = undefined;
  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Không tìm thấy ${target}`,
    codeLine: 5,
  };
}
