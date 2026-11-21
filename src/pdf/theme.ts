/**
 * Kleuren en papierformaat van het CV-sjabloon.
 *
 * Alles wat een kleur of een paginamaat is, staat hier. De maten van de
 * kolommen staan in `layout.ts`.
 */

import { rgb } from "pdf-lib";

/** A4 in PDF-punten. */
export const A4 = { width: 595.28, height: 841.89 } as const;

/** Donkerblauw van de band en van de sectiekoppen. */
export const NAVY = rgb(0.12, 0.16, 0.27);

/** Bodytekst. */
export const INK = rgb(0.13, 0.13, 0.14);

/** Meta-tekst, zoals periodes en functietitels. */
export const MUTED = rgb(0.42, 0.42, 0.46);

/** Scheidingslijn onder een sectiekop op wit papier. */
export const LINE = rgb(0.84, 0.84, 0.87);

/** Scheidingslijn onder een sectiekop op de grijze zijbalk. */
export const SIDEBAR_RULE = rgb(0.45, 0.48, 0.53);

/** Achtergrond van de linkerkolom. */
export const SIDEBAR = rgb(0.894, 0.894, 0.894);

export const WHITE = rgb(1, 1, 1);

/** De functietitel in de band. */
export const LABEL = rgb(0.82, 0.84, 0.9);
