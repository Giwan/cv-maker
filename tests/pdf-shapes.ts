import { readContentStreams } from "./pdf-content.ts";

export type ShapeColor = [number, number, number];

export interface FilledShape {
  color: ShapeColor;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface TextPosition {
  x: number;
  y: number;
}

const COLOR_LINE = /^([\d.]+) ([\d.]+) ([\d.]+) rg$/;
const MOVE_LINE = /^([-\d.]+) ([-\d.]+) [ml]$/;
const TRANSLATE_LINE = /^1 0 0 1 ([-\d.]+) ([-\d.]+) cm$/;
const TEXT_MATRIX = /^1 0 0 1 ([-\d.]+) ([-\d.]+) Tm$/;
const TEXT_SHOW = /^<([0-9a-fA-F]*)> Tj$/;

type Translation = { x: number; y: number };

export async function readFilledShapes(
  bytes: Uint8Array,
): Promise<FilledShape[]> {
  const [stream] = await readContentStreams(bytes);
  return parseFilledShapes(stream ?? "");
}

export async function readTextPositions(
  bytes: Uint8Array,
): Promise<Map<string, TextPosition>> {
  const [stream] = await readContentStreams(bytes);
  return parseTextPositions(stream ?? "");
}

interface ShapeState {
  shapes: FilledShape[];
  color: ShapeColor;
  points: [number, number][];
  translation: Translation;
  stack: Translation[];
}

function newShapeState(): ShapeState {
  return {
    shapes: [],
    color: [0, 0, 0],
    points: [],
    translation: { x: 0, y: 0 },
    stack: [],
  };
}

function readColor(line: string): ShapeColor | null {
  const match = line.match(COLOR_LINE);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function readTranslation(
  line: string,
  current: Translation,
): Translation | null {
  const match = line.match(TRANSLATE_LINE);
  if (!match) return null;
  return {
    x: current.x + Number(match[1]),
    y: current.y + Number(match[2]),
  };
}

function readPoint(
  line: string,
  translation: Translation,
): [number, number] | null {
  const match = line.match(MOVE_LINE);
  if (!match) return null;
  return [Number(match[1]) + translation.x, Number(match[2]) + translation.y];
}

function applyLine(state: ShapeState, line: string): void {
  const color = readColor(line);
  if (color) {
    state.color = color;
    return;
  }
  const translation = readTranslation(line, state.translation);
  if (translation) {
    state.translation = translation;
    return;
  }
  const point = readPoint(line, state.translation);
  if (point) {
    state.points.push(point);
    return;
  }
  if (line === "q") state.stack.push({ ...state.translation });
  if (line === "Q") state.translation = state.stack.pop() ?? { x: 0, y: 0 };
  if (line === "f" && state.points.length > 0) {
    state.shapes.push(toShape(state.color, state.points));
    state.points = [];
    return;
  }
  if (line === "n" || line === "S") state.points = [];
}

export function parseFilledShapes(stream: string): FilledShape[] {
  const state = newShapeState();
  for (const line of linesOf(stream)) applyLine(state, line);
  return state.shapes;
}

export function parseTextPositions(stream: string): Map<string, TextPosition> {
  const positions = new Map<string, TextPosition>();
  let pending: TextPosition | null = null;

  for (const line of linesOf(stream)) {
    const matrix = line.match(TEXT_MATRIX);
    if (matrix) {
      pending = { x: Number(matrix[1]), y: Number(matrix[2]) };
      continue;
    }
    const show = line.match(TEXT_SHOW);
    if (show && pending) {
      positions.set(decodeHex(show[1]), pending);
      pending = null;
    }
  }

  return positions;
}

function toShape(color: ShapeColor, points: [number, number][]): FilledShape {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return {
    color,
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

function linesOf(stream: string): string[] {
  return stream.split("\n").map((line) => line.trim()).filter(Boolean);
}

function decodeHex(hex: string): string {
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return new TextDecoder("latin1").decode(bytes);
}
