// parking lot engine: classic sliding-block Rush Hour. Vehicles occupy exact
// grid cells and can only slide forwards/backwards along their own orientation.
// The player's car sits on the exit row and must reach the open right edge.

import { PARKING_LOT_TEMPLATES } from "./parking-lot-templates";

export type ParkingLotDifficulty = "easy" | "medium" | "hard" | "expert";

export interface ParkingLotLevel {
  id: ParkingLotDifficulty;
  label: string;
  size: number;
  vehicles: number; // total vehicles including the player's car
  longChance: number; // chance of a length-3 bus / truck / trailer
  parMoves: number;
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const PARKING_LOT_LEVELS: Record<ParkingLotDifficulty, ParkingLotLevel> = {
  easy: { id: "easy", label: "Easy", size: 6, vehicles: 9, longChance: 0.15, parMoves: 6, parSeconds: 75, basePoints: 250, xp: 1, gems: 1, mode: "baby" },
  medium: { id: "medium", label: "Medium", size: 6, vehicles: 11, longChance: 0.18, parMoves: 9, parSeconds: 150, basePoints: 450, xp: 2, gems: 2, mode: "baby" },
  hard: { id: "hard", label: "Hard", size: 6, vehicles: 12, longChance: 0.18, parMoves: 12, parSeconds: 240, basePoints: 800, xp: 3, gems: 3, mode: "adult" },
  expert: { id: "expert", label: "Expert", size: 6, vehicles: 13, longChance: 0.18, parMoves: 20, parSeconds: 360, basePoints: 1600, xp: 4, gems: 5, mode: "adult" },
};

export const PARKING_LOT_DIFFICULTIES = Object.keys(PARKING_LOT_LEVELS) as ParkingLotDifficulty[];

export const PARKING_LOT_CAR_EMOJIS = ["🚗", "🚙", "🚕", "🚚", "🚐", "🚌", "🚎", "🏎️", "🚓", "🚑", "🚒", "🚜"] as const;

export const PARKING_LOT_COLORS = [
  { id: "red", name: "Red", hex: "#ef4444" },
  { id: "blue", name: "Blue", hex: "#3b82f6" },
  { id: "green", name: "Green", hex: "#22c55e" },
  { id: "amber", name: "Amber", hex: "#f59e0b" },
  { id: "violet", name: "Violet", hex: "#8b5cf6" },
  { id: "orange", name: "Orange", hex: "#f97316" },
  { id: "pink", name: "Pink", hex: "#ec4899" },
  { id: "teal", name: "Teal", hex: "#14b8a6" },
] as const;

export type VehicleKind = "target" | "car" | "bus" | "truck" | "trailer";
export const VEHICLE_KINDS: VehicleKind[] = ["target", "car", "bus", "truck", "trailer"];

export type ParkingLotOrientation = "h" | "v";

export interface ParkingLotVehicle {
  id: number;
  kind: VehicleKind;
  row: number;
  col: number;
  length: 2 | 3;
  orientation: ParkingLotOrientation;
  color: number;
  exited: boolean;
}

export interface ParkingLotMove {
  vehicleId: number;
  from: number;
  to: number;
  exited?: boolean;
}

export interface ParkingLotGameState {
  difficulty: ParkingLotDifficulty;
  size: number;
  exitRow: number;
  vehicles: ParkingLotVehicle[];
  moves: number;
  history: ParkingLotMove[];
  startedAt: number;
  finishedAt: number | null;
  won: boolean;
}

export interface ParkingLotHintMove {
  vehicleId: number;
  exited: boolean;
  target?: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function parkingLotExitRow(size: number): number {
  return Math.floor((size - 1) / 2);
}

export function vehicleCells(v: Pick<ParkingLotVehicle, "row" | "col" | "length" | "orientation">): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let i = 0; i < v.length; i++) {
    cells.push(v.orientation === "h" ? [v.row, v.col + i] : [v.row + i, v.col]);
  }
  return cells;
}

export function vehicleAxisPosition(v: Pick<ParkingLotVehicle, "row" | "col" | "orientation">): number {
  return v.orientation === "h" ? v.col : v.row;
}

function setVehicleAxisPosition(v: ParkingLotVehicle, p: number): void {
  if (v.orientation === "h") v.col = p;
  else v.row = p;
}

function buildOccupancy(vehicles: ParkingLotVehicle[], size: number, skipId?: number): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  for (const v of vehicles) {
    if (v.exited || v.id === skipId) continue;
    for (const [r, c] of vehicleCells(v)) {
      if (r >= 0 && r < size && c >= 0 && c < size) grid[r][c] = true;
    }
  }
  return grid;
}

function cellsFreeAt(v: ParkingLotVehicle, occ: boolean[][], p: number, size: number): boolean {
  if (p < 0 || p > size - v.length) return false;
  for (let k = 0; k < v.length; k++) {
    const r = v.orientation === "h" ? v.row : p + k;
    const c = v.orientation === "h" ? p + k : v.col;
    if (r < 0 || r >= size || c < 0 || c >= size || occ[r][c]) return false;
  }
  return true;
}

export function canSlideVehicle(
  vehicles: ParkingLotVehicle[],
  size: number,
  vehicleId: number,
  position: number,
): boolean {
  const v = vehicles.find((item) => item.id === vehicleId);
  if (!v || v.exited) return false;
  const current = vehicleAxisPosition(v);
  if (position === current) return false;
  if (position < 0 || position > size - v.length) return false;
  const occ = buildOccupancy(vehicles, size, vehicleId);
  const step = position > current ? 1 : -1;
  for (let p = current + step; ; p += step) {
    if (!cellsFreeAt(v, occ, p, size)) return false;
    if (p === position) return true;
  }
}

/** Every position this vehicle can slide to in one move (both directions). */
export function vehicleSlideTargets(
  vehicles: ParkingLotVehicle[],
  size: number,
  vehicleId: number,
): number[] {
  const v = vehicles.find((item) => item.id === vehicleId);
  if (!v || v.exited) return [];
  const current = vehicleAxisPosition(v);
  const occ = buildOccupancy(vehicles, size, vehicleId);
  const targets: number[] = [];
  for (const step of [-1, 1]) {
    for (let p = current + step; p >= 0 && p <= size - v.length; p += step) {
      if (!cellsFreeAt(v, occ, p, size)) break;
      targets.push(p);
    }
  }
  return targets.sort((a, b) => Math.abs(a - current) - Math.abs(b - current));
}

/** True when the player's car has a clear lane to the right-hand exit. */
export function canExitParkingLot(vehicles: ParkingLotVehicle[], size: number, exitRow: number): boolean {
  const target = vehicles.find((v) => v.kind === "target");
  if (!target || target.exited) return false;
  if (target.row !== exitRow) return false;
  const occ = buildOccupancy(vehicles, size, target.id);
  for (let c = target.col + target.length; c < size; c++) {
    if (occ[exitRow][c]) return false;
  }
  return true;
}

export function canExitVehicle(state: Pick<ParkingLotGameState, "vehicles" | "size" | "exitRow" | "won">): boolean {
  return !state.won && canExitParkingLot(state.vehicles, state.size, state.exitRow);
}

export function parkingLotDeadlocked(state: Pick<ParkingLotGameState, "vehicles" | "size" | "exitRow" | "won">): boolean {
  if (state.won) return false;
  if (canExitParkingLot(state.vehicles, state.size, state.exitRow)) return false;
  return !state.vehicles.some(
    (v) => !v.exited && vehicleSlideTargets(state.vehicles, state.size, v.id).length > 0,
  );
}

export function isParkingLotWon(state: Pick<ParkingLotGameState, "vehicles">): boolean {
  const target = state.vehicles.find((v) => v.kind === "target");
  return Boolean(target?.exited);
}

interface SolverResult {
  moves: number;
  firstMove: ParkingLotHintMove | null;
}

/**
 * Shortest-path BFS to a position where the player's car can exit. Returns
 * the optimal action count (including the final exit action) and the first
 * move to play from the supplied board. Capped for bounded runtime.
 */
export function solveParkingLot(
  vehicles: ParkingLotVehicle[],
  size: number,
  exitRow: number,
  cap = 90_000,
  trackFirstMove = false,
): SolverResult | null {
  const n = vehicles.length;
  const h = new Uint8Array(n);
  const len = new Uint8Array(n);
  const fixedRow = new Int8Array(n);
  const fixedCol = new Int8Array(n);
  const ids = new Int16Array(n);
  let targetIdx = -1;
  const pos0 = new Int8Array(n);
  for (let i = 0; i < n; i++) {
    const v = vehicles[i];
    if (v.kind === "target") targetIdx = i;
    h[i] = v.orientation === "h" ? 1 : 0;
    len[i] = v.length;
    fixedRow[i] = v.row;
    fixedCol[i] = v.col;
    ids[i] = v.id;
    pos0[i] = v.orientation === "h" ? v.col : v.row;
  }
  if (targetIdx < 0 || vehicles[targetIdx].exited) return null;

  const laneClear = (items: Int8Array): boolean => {
    const tp = items[targetIdx];
    const target = vehicles[targetIdx];
    const minC = tp + target.length;
    for (let j = 0; j < n; j++) {
      if (j === targetIdx) continue;
      const jp = items[j];
      if (h[j]) {
        if (fixedRow[j] === exitRow && jp + len[j] > minC && jp < size) return false;
      } else if (jp <= exitRow && exitRow < jp + len[j] && fixedCol[j] >= minC) {
        return false;
      }
    }
    return true;
  };

  if (laneClear(pos0)) {
    return { moves: 1, firstMove: { vehicleId: ids[targetIdx], exited: true } };
  }

  const keyOf = (items: Int8Array): string => {
    let key = "";
    for (let i = 0; i < n; i++) key += String.fromCharCode(items[i] + 2);
    return key;
  };
  const occ = Array.from({ length: size }, () => new Uint8Array(size));
  const seen = new Set<string>([keyOf(pos0)]);
  let frontier: Int8Array[] = [pos0];
  let frontierFirst: (ParkingLotHintMove | null)[] = [null];
  let depth = 0;

  while (frontier.length > 0 && seen.size < cap) {
    depth++;
    const next: Int8Array[] = [];
    const nextFirst: (ParkingLotHintMove | null)[] = [];
    for (let f = 0; f < frontier.length; f++) {
      const items = frontier[f];
      const inheritedFirst = trackFirstMove ? frontierFirst[f] : null;
      for (let r = 0; r < size; r++) occ[r].fill(0);
      for (let i = 0; i < n; i++) {
        const p = items[i];
        for (let k = 0; k < len[i]; k++) {
          const r = h[i] ? fixedRow[i] : p + k;
          const c = h[i] ? p + k : fixedCol[i];
          occ[r][c] = 1;
        }
      }
      for (let i = 0; i < n; i++) {
        const cur = items[i];
        for (let k = 0; k < len[i]; k++) {
          const r = h[i] ? fixedRow[i] : cur + k;
          const c = h[i] ? cur + k : fixedCol[i];
          occ[r][c] = 0;
        }
        for (const dir of [-1, 1]) {
          for (let p = cur + dir; p >= 0 && p <= size - len[i]; p += dir) {
            let free = true;
            for (let k = 0; k < len[i]; k++) {
              const r = h[i] ? fixedRow[i] : p + k;
              const c = h[i] ? p + k : fixedCol[i];
              if (occ[r][c]) { free = false; break; }
            }
            if (!free) break;
            const copy = items.slice();
            copy[i] = p;
            const key = keyOf(copy);
            if (seen.has(key)) continue;
            seen.add(key);
            const first = inheritedFirst ?? { vehicleId: ids[i], exited: false, target: p };
            if (laneClear(copy)) {
              return { moves: depth + 1, firstMove: trackFirstMove ? first : null };
            }
            next.push(copy);
            nextFirst.push(first);
            if (seen.size >= cap) break;
          }
          if (seen.size >= cap) break;
        }
        for (let k = 0; k < len[i]; k++) {
          const r = h[i] ? fixedRow[i] : cur + k;
          const c = h[i] ? cur + k : fixedCol[i];
          occ[r][c] = 1;
        }
        if (seen.size >= cap) break;
      }
      if (seen.size >= cap) break;
    }
    frontier = next;
    frontierFirst = trackFirstMove ? nextFirst : next.map(() => null);
  }
  return null;
}

/** One good move for hints. Falls back to any legal move when BFS is capped. */
export function suggestParkingLotMove(
  state: Pick<ParkingLotGameState, "vehicles" | "size" | "exitRow" | "won">,
  seed = 1,
): ParkingLotHintMove | null {
  if (state.won) return null;
  const target = state.vehicles.find((v) => v.kind === "target");
  if (target && !target.exited && canExitParkingLot(state.vehicles, state.size, state.exitRow)) {
    return { vehicleId: target.id, exited: true };
  }
  const solved = solveParkingLot(state.vehicles, state.size, state.exitRow, 60_000, true);
  if (solved?.firstMove) return solved.firstMove;

  // Fallback: pick a legal move that frees the exit lane / moves blockers.
  const rng = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const exitRow = state.exitRow;
  const targetCol = target?.col ?? 0;
  const options: Array<{ move: ParkingLotHintMove; score: number }> = [];
  for (const v of state.vehicles) {
    if (v.exited) continue;
    const candidates = vehicleSlideTargets(state.vehicles, state.size, v.id);
    for (const p of candidates) {
      let score = rng() * 0.1;
      const copy = state.vehicles.map((item) => ({ ...item }));
      const moving = copy.find((item) => item.id === v.id)!;
      setVehicleAxisPosition(moving, p);
      if (v.kind === "target") {
        score += p > v.col ? 5 : 0.2;
      } else {
        const onExitRow = vehicleCells(moving).filter(([r, c]) => r === exitRow && c >= targetCol);
        const wasBlocking = vehicleCells(v).some(([r, c]) => r === exitRow && c >= targetCol);
        if (wasBlocking && onExitRow.length === 0) score += 4;
        else if (!wasBlocking && onExitRow.length > 0) score -= 2;
        if (canExitParkingLot(copy, state.size, exitRow)) score += 6;
      }
      options.push({ move: { vehicleId: v.id, exited: false, target: p }, score });
    }
  }
  options.sort((a, b) => b.score - a.score);
  return options[0]?.move ?? null;
}

// ── Generation ─────────────────────────────────────────────────────────────

const puzzleCache = new Map<string, ParkingLotVehicle[]>();

export function generateParkingLotPuzzle(difficulty: ParkingLotDifficulty, seed: number): ParkingLotVehicle[] {
  const level = PARKING_LOT_LEVELS[difficulty];
  const cacheKey = `${difficulty}:${seed}`;
  const cached = puzzleCache.get(cacheKey);
  if (cached) return cached.map((v) => ({ ...v }));

  const templates = PARKING_LOT_TEMPLATES[difficulty];
  const rng = mulberry32((hashSeed(cacheKey) ^ (seed >>> 0) ^ 0x9e3779b9) >>> 0);
  const template = templates[Math.floor(rng() * templates.length)];
  const exitRow = parkingLotExitRow(level.size);
  const colorOffset = 1 + Math.floor(rng() * (PARKING_LOT_COLORS.length - 1));
  const vehicles: ParkingLotVehicle[] = template.map((entry, index) => {
    const [row, col, length, orientation] = entry;
    const isTarget = index === 0;
    const kind: VehicleKind = isTarget
      ? "target"
      : length === 2
        ? "car"
        : rng() < 0.34 ? "bus" : rng() < 0.5 ? "truck" : "trailer";
    return {
      id: index,
      kind,
      row: isTarget ? exitRow : row,
      col,
      length: length as 2 | 3,
      orientation: orientation === 0 ? "h" : "v",
      color: isTarget
        ? 0
        : 1 + ((index - 1 + colorOffset) % Math.max(1, PARKING_LOT_COLORS.length - 1)),
      exited: false,
    };
  });
  puzzleCache.set(cacheKey, vehicles);
  return vehicles.map((v) => ({ ...v }));
}

export function createParkingLotGame(difficulty: ParkingLotDifficulty, seed: number): ParkingLotGameState {
  const level = PARKING_LOT_LEVELS[difficulty];
  return {
    difficulty,
    size: level.size,
    exitRow: parkingLotExitRow(level.size),
    vehicles: generateParkingLotPuzzle(difficulty, seed),
    moves: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
  };
}

export function parkingLotVehiclesForSeed(difficulty: ParkingLotDifficulty, seed: number): ParkingLotVehicle[] {
  return generateParkingLotPuzzle(difficulty, seed);
}

function cloneVehicles(vehicles: ParkingLotVehicle[]): ParkingLotVehicle[] {
  return vehicles.map((v) => ({ ...v }));
}

export function applyParkingLotMove(state: ParkingLotGameState, move: ParkingLotMove): ParkingLotGameState | null {
  if (state.won) return null;
  const vehicle = state.vehicles.find((v) => v.id === move.vehicleId);
  if (!vehicle || vehicle.exited) return null;
  if (move.exited) {
    if (vehicle.kind !== "target" || !canExitParkingLot(state.vehicles, state.size, state.exitRow)) return null;
    const vehicles = cloneVehicles(state.vehicles);
    const target = vehicles.find((v) => v.id === vehicle.id)!;
    const from = target.col;
    target.exited = true;
    const history = [...state.history, { vehicleId: target.id, from, to: target.col, exited: true }];
    return { ...state, vehicles, moves: state.moves + 1, history, won: true, finishedAt: Date.now() };
  }
  if (!canSlideVehicle(state.vehicles, state.size, move.vehicleId, move.to)) return null;
  const vehicles = cloneVehicles(state.vehicles);
  const target = vehicles.find((v) => v.id === vehicle.id)!;
  const from = vehicleAxisPosition(target);
  setVehicleAxisPosition(target, move.to);
  const history = [...state.history, { vehicleId: target.id, from, to: move.to }];
  return { ...state, vehicles, moves: state.moves + 1, history };
}

export function undoParkingLotMove(state: ParkingLotGameState): ParkingLotGameState | null {
  if (state.history.length === 0) return null;
  const move = state.history[state.history.length - 1];
  const vehicles = cloneVehicles(state.vehicles);
  const vehicle = vehicles.find((v) => v.id === move.vehicleId);
  if (!vehicle) return null;
  if (move.exited) {
    vehicle.exited = false;
    return {
      ...state,
      vehicles,
      moves: Math.max(0, state.moves - 1),
      history: state.history.slice(0, -1),
      won: false,
      finishedAt: null,
    };
  }
  setVehicleAxisPosition(vehicle, move.from);
  return {
    ...state,
    vehicles,
    moves: Math.max(0, state.moves - 1),
    history: state.history.slice(0, -1),
    won: false,
    finishedAt: null,
  };
}

export function parkingLotProgress(state: ParkingLotGameState): number {
  if (state.won) return 1;
  const target = state.vehicles.find((v) => v.kind === "target");
  if (!target) return 0;
  const maxCol = Math.max(1, state.size - target.length);
  const advance = Math.min(1, target.col / maxCol);
  return Math.max(0.05, 0.25 + advance * 0.5);
}

export function parkingLotScore(
  difficulty: ParkingLotDifficulty,
  elapsedSeconds: number,
  moves: number,
): number {
  const level = PARKING_LOT_LEVELS[difficulty];
  const moveFactor = Math.max(0.2, Math.min(1.6, level.parMoves / Math.max(1, moves)));
  const timeFactor = Math.max(0.3, Math.min(1.5, level.parSeconds / Math.max(1, elapsedSeconds)));
  return Math.round(level.basePoints * moveFactor * timeFactor);
}

// ── Serialization ──────────────────────────────────────────────────────────

function vehicleToEntry(v: ParkingLotVehicle): number[] {
  return [
    v.id, v.row, v.col, v.length,
    v.orientation === "h" ? 0 : 1,
    v.color,
    VEHICLE_KINDS.indexOf(v.kind),
    v.exited ? 1 : 0,
  ];
}

function moveToEntry(m: ParkingLotMove): number[] {
  return [m.vehicleId, m.from, m.to, m.exited ? 1 : 0];
}

export function serializeParkingLotGame(state: ParkingLotGameState): string {
  const payload = {
    d: state.difficulty,
    z: state.size,
    e: state.exitRow,
    v: state.vehicles.map(vehicleToEntry),
    m: state.moves,
    h: state.history.map(moveToEntry),
    w: state.won ? 1 : 0,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

function parseVehicles(raw: unknown, size: number, exitRow: number): ParkingLotVehicle[] | null {
  if (!Array.isArray(raw)) return null;
  const vehicles: ParkingLotVehicle[] = [];
  const ids = new Set<number>();
  for (const entry of raw) {
    if (!Array.isArray(entry) || entry.length < 8) return null;
    const [id, row, col, length, orientation, color, kindIndex, exited] = entry.map(Number);
    if (!Number.isInteger(id) || id < 0 || ids.has(id)) return null;
    if (!Number.isInteger(row) || !Number.isInteger(col)) return null;
    if (length !== 2 && length !== 3) return null;
    if (orientation !== 0 && orientation !== 1) return null;
    if (!Number.isInteger(kindIndex) || kindIndex < 0 || kindIndex >= VEHICLE_KINDS.length) return null;
    const kind = VEHICLE_KINDS[kindIndex];
    if (kind === "target" && (orientation !== 0 || row !== exitRow)) return null;
    vehicles.push({
      id,
      kind,
      row,
      col,
      length: length as 2 | 3,
      orientation: orientation === 0 ? "h" : "v",
      color: Math.max(0, Number.isFinite(color) ? Math.floor(color) : 0) % PARKING_LOT_COLORS.length,
      exited: exited === 1,
    });
    ids.add(id);
  }
  const targets = vehicles.filter((v) => v.kind === "target");
  if (targets.length !== 1) return null;
  const occ = Array.from({ length: size }, () => Array(size).fill(false));
  for (const v of vehicles) {
    if (v.exited) {
      if (v.kind !== "target") return null;
      continue;
    }
    if (v.row < 0 || v.col < 0 || v.row >= size || v.col >= size) return null;
    if (v.orientation === "h" && v.col + v.length > size) return null;
    if (v.orientation === "v" && v.row + v.length > size) return null;
    for (const [r, c] of vehicleCells(v)) {
      if (occ[r][c]) return null;
      occ[r][c] = true;
    }
  }
  return vehicles;
}

export function parseParkingLotGame(difficulty: ParkingLotDifficulty, data: string | null): ParkingLotGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as { d?: string; z?: number; e?: number; v?: unknown; m?: number; h?: unknown; w?: number };
    if (saved.d !== difficulty) return null;
    const level = PARKING_LOT_LEVELS[difficulty];
    const size = typeof saved.z === "number" ? saved.z : level.size;
    if (size !== level.size) return null;
    const exitRow = typeof saved.e === "number" && Number.isInteger(saved.e) ? saved.e : parkingLotExitRow(size);
    if (exitRow !== parkingLotExitRow(size)) return null;
    const vehicles = parseVehicles(saved.v, size, exitRow);
    if (!vehicles || vehicles.length !== level.vehicles) return null;
    const history: ParkingLotMove[] = [];
    if (Array.isArray(saved.h)) {
      for (const entry of saved.h) {
        if (!Array.isArray(entry) || entry.length < 4) return null;
        const [vehicleId, from, to, exited] = entry.map(Number);
        if (!vehicles.some((v) => v.id === vehicleId)) return null;
        if (!Number.isInteger(from) || !Number.isInteger(to)) return null;
        history.push({ vehicleId, from, to, ...(exited === 1 ? { exited: true } : {}) });
      }
    }
    const target = vehicles.find((v) => v.kind === "target")!;
    const won = target.exited;
    if (target.exited && !(saved.w === 1 || saved.w === undefined)) return null;
    return {
      difficulty,
      size,
      exitRow,
      vehicles,
      moves: Math.max(0, Number(saved.m) || 0),
      history,
      startedAt: Date.now(),
      finishedAt: won ? Date.now() : null,
      won,
    };
  } catch {
    return null;
  }
}
