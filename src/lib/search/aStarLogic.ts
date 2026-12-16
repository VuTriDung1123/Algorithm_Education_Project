export const ASTAR_ROWS = 8;
export const ASTAR_COLS = 12;
export const ASTAR_MAX_STEPS = 1500;

export type AStarPreset = 'standard' | 'u-trap' | 'blocked';

export type AStarCellStatus =
  | 'EMPTY'
  | 'WALL'
  | 'START'
  | 'GOAL'
  | 'OPEN'
  | 'CLOSED'
  | 'CURRENT'
  | 'PATH';

export interface GridCoord {
  row: number;
  col: number;
}

export interface AStarCell {
  row: number;
  col: number;
  isWall: boolean;
  status: AStarCellStatus;
  g: number | null;
  h: number | null;
  f: number | null;
}

export interface AStarFrontierItem {
  row: number;
  col: number;
  g: number;
  h: number;
  f: number;
}

export interface AStarStep {
  grid: AStarCell[][];
  current: AStarFrontierItem | null;
  openSet: AStarFrontierItem[];
  closedCount: number;
  path: GridCoord[];
  found: boolean;
  terminated: boolean;
  message: string;
  codeLine: number;
}

export const ASTAR_START: GridCoord = { row: 3, col: 1 };
export const ASTAR_GOAL: GridCoord = { row: 3, col: 10 };

const PRESET_PATTERNS: Record<AStarPreset, readonly string[]> = {
  // Mê cung chuẩn: 2 hành lang cạnh tranh (trên ngắn hơn = 15 bước, dưới = 17 bước) cùng các góc cụt
  standard: [
    '...#....#...',
    '...#.##.#...',
    '...#.#....#.',
    '.S...#.##.G.',
    '..##.#.#....',
    '...#...#.##.',
    '.#.###.#....',
    '.........#..',
  ],
  // Chữ U (Bẫy Heuristic): tường chữ U hứng thẳng hướng đi từ S → G, buộc A* khám phá lòng U rồi vòng ra ngoài
  'u-trap': [
    '............',
    '...#####....',
    '.......#....',
    '.S.....#..G.',
    '.......#....',
    '...#####....',
    '............',
    '............',
  ],
  // Không có đường đi: bức tường dọc chắn kín cột 5 ngăn cách hoàn toàn S và G
  blocked: [
    '.....#......',
    '.....#..##..',
    '..#..#..#...',
    '.S#..#....G.',
    '..#..#..#...',
    '.....#..##..',
    '.....#......',
    '.....#......',
  ],
};

const DIRECTIONS: readonly [number, number][] = [
  [-1, 0], // Lên
  [0, 1],  // Phải
  [1, 0],  // Xuống
  [0, -1], // Trái
];

export const coordKey = (row: number, col: number): string => `${row},${col}`;

export const manhattanDistance = (a: GridCoord, b: GridCoord): number =>
  Math.abs(a.row - b.row) + Math.abs(a.col - b.col);

export const createEmptyWalls = (): boolean[][] =>
  Array.from({ length: ASTAR_ROWS }, () =>
    Array<boolean>(ASTAR_COLS).fill(false)
  );

export const createPresetWalls = (preset: AStarPreset): boolean[][] => {
  const pattern = PRESET_PATTERNS[preset];
  return Array.from({ length: ASTAR_ROWS }, (_, r) =>
    Array.from({ length: ASTAR_COLS }, (__, c) => {
      if (
        (r === ASTAR_START.row && c === ASTAR_START.col) ||
        (r === ASTAR_GOAL.row && c === ASTAR_GOAL.col)
      ) {
        return false;
      }
      return pattern[r]?.[c] === '#';
    })
  );
};

export const cloneWalls = (walls: boolean[][]): boolean[][] =>
  walls.map((row) => [...row]);

export const createInitialAStarGrid = (
  walls: boolean[][],
  start: GridCoord = ASTAR_START,
  goal: GridCoord = ASTAR_GOAL
): AStarCell[][] =>
  Array.from({ length: ASTAR_ROWS }, (_, row) =>
    Array.from({ length: ASTAR_COLS }, (__, col) => {
      const isStart = row === start.row && col === start.col;
      const isGoal = row === goal.row && col === goal.col;
      const isWall = !isStart && !isGoal && Boolean(walls[row]?.[col]);
      const status: AStarCellStatus = isStart
        ? 'START'
        : isGoal
          ? 'GOAL'
          : isWall
            ? 'WALL'
            : 'EMPTY';

      return {
        row,
        col,
        isWall,
        status,
        g: null,
        h: null,
        f: null,
      };
    })
  );

const cloneGrid = (grid: AStarCell[][]): AStarCell[][] =>
  grid.map((row) => row.map((cell) => ({ ...cell })));

const reconstructPath = (
  parentMap: Map<string, GridCoord>,
  goal: GridCoord
): GridCoord[] => {
  const path: GridCoord[] = [{ row: goal.row, col: goal.col }];
  const visited = new Set<string>([coordKey(goal.row, goal.col)]);
  let curr = goal;

  while (true) {
    const prev = parentMap.get(coordKey(curr.row, curr.col));
    if (!prev) break;
    const key = coordKey(prev.row, prev.col);
    if (visited.has(key)) break;
    visited.add(key);
    path.push({ row: prev.row, col: prev.col });
    curr = prev;
  }

  path.reverse();
  return path;
};

const compareFrontier = (a: AStarFrontierItem, b: AStarFrontierItem): number =>
  a.f - b.f || a.h - b.h || a.row - b.row || a.col - b.col;

export function* generateAStarSteps(
  walls: boolean[][],
  start: GridCoord = ASTAR_START,
  goal: GridCoord = ASTAR_GOAL
): Generator<AStarStep> {
  const rows = walls.length > 0 ? walls.length : ASTAR_ROWS;
  const cols = walls[0]?.length ? walls[0].length : ASTAR_COLS;

  const isWallAt = (r: number, c: number): boolean => {
    if (
      (r === start.row && c === start.col) ||
      (r === goal.row && c === goal.col)
    ) {
      return false;
    }
    return Boolean(walls[r]?.[c]);
  };

  const gScore: number[][] = Array.from({ length: rows }, () =>
    Array<number>(cols).fill(Infinity)
  );
  const hScore: (number | null)[][] = Array.from({ length: rows }, () =>
    Array<number | null>(cols).fill(null)
  );
  const fScore: (number | null)[][] = Array.from({ length: rows }, () =>
    Array<number | null>(cols).fill(null)
  );

  const openMap = new Map<string, AStarFrontierItem>();
  const closedSet = new Set<string>();
  const parentMap = new Map<string, GridCoord>();

  const startH = manhattanDistance(start, goal);
  gScore[start.row][start.col] = 0;
  hScore[start.row][start.col] = startH;
  fScore[start.row][start.col] = startH;

  const startItem: AStarFrontierItem = {
    row: start.row,
    col: start.col,
    g: 0,
    h: startH,
    f: startH,
  };
  openMap.set(coordKey(start.row, start.col), startItem);

  const getSortedOpen = (): AStarFrontierItem[] =>
    Array.from(openMap.values())
      .map((item) => ({ ...item }))
      .sort(compareFrontier);

  const snapshotGrid = (
    current: AStarFrontierItem | null,
    path: GridCoord[]
  ): AStarCell[][] => {
    const pathSet = new Set(path.map((p) => coordKey(p.row, p.col)));
    const grid: AStarCell[][] = Array.from({ length: rows }, (_, row) =>
      Array.from({ length: cols }, (__, col) => {
        const key = coordKey(row, col);
        const wall = isWallAt(row, col);
        const isStart = row === start.row && col === start.col;
        const isGoal = row === goal.row && col === goal.col;
        const isCurrent =
          current !== null && current.row === row && current.col === col;

        let status: AStarCellStatus = 'EMPTY';
        if (wall) {
          status = 'WALL';
        } else if (pathSet.has(key)) {
          status = 'PATH';
        } else if (isCurrent) {
          status = 'CURRENT';
        } else if (isStart) {
          status = 'START';
        } else if (isGoal) {
          status = 'GOAL';
        } else if (openMap.has(key)) {
          status = 'OPEN';
        } else if (closedSet.has(key)) {
          status = 'CLOSED';
        }

        const gVal = gScore[row][col];
        return {
          row,
          col,
          isWall: wall,
          status,
          g: gVal === Infinity ? null : gVal,
          h: hScore[row][col],
          f: fScore[row][col],
        };
      })
    );
    return cloneGrid(grid);
  };

  let emitted = 0;
  const makeStep = (
    current: AStarFrontierItem | null,
    path: GridCoord[],
    found: boolean,
    terminated: boolean,
    message: string,
    codeLine: number
  ): AStarStep => {
    emitted += 1;
    return {
      grid: snapshotGrid(current, path),
      current: current ? { ...current } : null,
      openSet: getSortedOpen(),
      closedCount: closedSet.size,
      path: path.map((p) => ({ ...p })),
      found,
      terminated,
      message,
      codeLine,
    };
  };

  yield makeStep(
    null,
    [],
    false,
    false,
    `Khởi tạo A*: Đưa S(${start.row}, ${start.col}) vào Open Set với g = 0, h = ${startH}, f = ${startH}.`,
    5
  );

  while (openMap.size > 0 && emitted < ASTAR_MAX_STEPS - 2) {
    const sortedOpen = getSortedOpen();
    const current = sortedOpen[0];
    if (!current) break;

    const currentKey = coordKey(current.row, current.col);
    openMap.delete(currentKey);

    // Kiểm tra đã chạm đích G chưa
    if (current.row === goal.row && current.col === goal.col) {
      closedSet.add(currentKey);
      const optimalPath = reconstructPath(parentMap, goal);
      const pathLen = Math.max(0, optimalPath.length - 1);

      yield makeStep(
        current,
        optimalPath,
        true,
        true,
        `Tìm thấy đường đi ngắn nhất tới G(${goal.row}, ${goal.col})! Độ dài tối ưu = ${pathLen} bước (đã mở rộng ${closedSet.size} ô).`,
        12
      );
      return;
    }

    yield makeStep(
      current,
      [],
      false,
      false,
      `Chọn ô (${current.row}, ${current.col}) có f thấp nhất từ Open Set: f = ${current.f} (g = ${current.g} + h = ${current.h}).`,
      9
    );

    closedSet.add(currentKey);

    for (const [dr, dc] of DIRECTIONS) {
      if (emitted >= ASTAR_MAX_STEPS - 2) break;

      const nr = current.row + dr;
      const nc = current.col + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (isWallAt(nr, nc)) continue;

      const nbKey = coordKey(nr, nc);
      if (closedSet.has(nbKey)) continue;

      const tentativeG = current.g + 1;
      if (tentativeG < gScore[nr][nc]) {
        const nbH = manhattanDistance({ row: nr, col: nc }, goal);
        const nbF = tentativeG + nbH;
        const wasInOpen = openMap.has(nbKey);

        parentMap.set(nbKey, { row: current.row, col: current.col });
        gScore[nr][nc] = tentativeG;
        hScore[nr][nc] = nbH;
        fScore[nr][nc] = nbF;

        openMap.set(nbKey, {
          row: nr,
          col: nc,
          g: tentativeG,
          h: nbH,
          f: nbF,
        });

        yield makeStep(
          current,
          [],
          false,
          false,
          `${wasInOpen ? 'Cập nhật' : 'Mở rộng'} ô (${nr}, ${nc}): g = ${tentativeG}, h = ${nbH} → f = ${nbF}.`,
          22
        );
      }
    }
  }

  yield makeStep(
    null,
    [],
    false,
    true,
    `Không tìm thấy đường đi! Open Set đã rỗng sau khi duyệt ${closedSet.size} ô có thể tiếp cận.`,
    27
  );
}
