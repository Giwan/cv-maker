/**
 * Hulpjes voor PDF-tests: leest de gevulde rechthoeken en de tekstposities uit
 * een gerenderde PDF, zodat een test de echte geometrie kan controleren.
 */

import { readContentStreams } from "./pdf-content.ts";

/** Kleur zoals pdf-lib die in de stream schrijft: drie getallen 0–1. */
export type ShapeColor = [number, number, number];

/** Een gevulde vorm uit de content-stream, met zijn uiterste coördinaten. */
export interface FilledShape {
  color: ShapeColor;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Een tekststuk met de positie waarop het is geplaatst. */
export interface TextPosition {
  x: number;
  y: number;
}

const COLOR_LINE = /^([\d.]+) ([\d.]+) ([\d.]+) rg$/;
const MOVE_LINE = /^([-\d.]+) ([-\d.]+) [ml]$/;
const TRANSLATE_LINE = /^1 0 0 1 ([-\d.]+) ([-\d.]+) cm$/;
const TEXT_MATRIX = /^1 0 0 1 ([-\d.]+) ([-\d.]+) Tm$/;
const TEXT_SHOW = /^<([0-9a-fA-F]*)> Tj$/;

/** Verschuiving van het huidige coördinatenstelsel. */
type Translation = { x: number; y: number };

/**
 * Alle gevulde vormen van de eerste pagina. Paden die alleen als uitsnede
 * dienen (`W n`) hebben geen `f` en vallen daarmee af.
 */
export async function readFilledShapes(
  bytes: Uint8Array,
): Promise<FilledShape[]> {
  const [stream] = await readContentStreams(bytes);
  return parseFilledShapes(stream ?? "");
}

/** Alle tekststukken van de eerste pagina, met hun positie. */
export async function readTextPositions(
  bytes: Uint8Array,
): Promise<Map<string, TextPosition>> {
  const [stream] = await readContentStreams(bytes);
  return parseTextPositions(stream ?? "");
}

/**
 * Pakt de vormen uit één content-stream. Punten worden verschoven met de
 * actieve `cm`-translatie, want pdf-lib tekent rechthoeken in een verplaatst
 * coördinatenstelsel.
 */
export function parseFilledShapes(stream: string): FilledShape[] {
  const shapes: FilledShape[] = [];
  let color: ShapeColor = [0, 0, 0];
  let points: [number, number][] = [];
  let translation: Translation = { x: 0, y: 0 };
  const stack: Translation[] = [];

  for (const line of linesOf(stream)) {
    const colorMatch = line.match(COLOR_LINE);
    if (colorMatch) {
      color = [
        Number(colorMatch[1]),
        Number(colorMatch[2]),
        Number(colorMatch[3]),
      ];
      continue;
    }
    const translateMatch = line.match(TRANSLATE_LINE);
    if (translateMatch) {
      translation = {
        x: translation.x + Number(translateMatch[1]),
        y: translation.y + Number(translateMatch[2]),
      };
      continue;
    }
    const moveMatch = line.match(MOVE_LINE);
    if (moveMatch) {
      points.push([
        Number(moveMatch[1]) + translation.x,
        Number(moveMatch[2]) + translation.y,
      ]);
      continue;
    }
    if (line === "q") stack.push({ ...translation });
    if (line === "Q") translation = stack.pop() ?? { x: 0, y: 0 };
    if (line === "f" && points.length > 0) {
      shapes.push(toShape(color, points));
      points = [];
      continue;
    }
    if (line === "n" || line === "S") points = [];
  }

  return shapes;
}

/** Pakt de tekststukken uit één content-stream. */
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

/** Zet een reeks punten om naar een vorm met zijn uiterste coördinaten. */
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

/** De regels van een stream, zonder lege regels en zonder spaties eromheen. */
function linesOf(stream: string): string[] {
  return stream.split("\n").map((line) => line.trim()).filter(Boolean);
}

/** `<48454C4C4F>` → "HELLO". */
function decodeHex(hex: string): string {
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return new TextDecoder("latin1").decode(bytes);
}
