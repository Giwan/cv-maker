/**
 * Maten van het CV-sjabloon, uitgedrukt in PDF-punten.
 *
 * De verhoudingen komen uit `docs/voorbeeld-sjabloon-cv.jpg`. Die afbeelding is
 * 656 px breed voor een A4-pagina, dus 1 px ≈ 0,91 pt. De grijze kolom is daar
 * 202 px breed: 184 pt, ofwel 31% van de paginabreedte. De tekst erbinnen houdt
 * 20 pt afstand tot de randen, net als in het voorbeeld.
 */

import type { Column, HeaderText, PhotoBox, Rect } from "../types/pdf.ts";
import { A4 } from "./theme.ts";

/** Hoogte van de donkerblauwe band op pagina 1. */
export const BAND_HEIGHT = 118;

/** Hoogte van de dunne band op vervolgpagina's. */
export const SLIM_BAND_HEIGHT = 42;

/** Breedte van de grijze zijbalk, gemeten vanaf de linkerpaginarand. */
export const SIDEBAR_WIDTH = 184;

/** Witruimte tussen de rand van de zijbalk en de tekst erin. */
export const SIDEBAR_PADDING = 20;

/** Lege strook tussen de zijbalk en de rechterkolom. */
export const COLUMN_GAP = 20;

/** Marge rechts van de rechterkolom. */
export const RIGHT_MARGIN = 40;

/** Vrije ruimte onderaan; hier stopt het vullen van een kolom. */
export const BOTTOM_MARGIN = 60;

/** Diameter van de ronde foto in de band, en de witte ring eromheen. */
export const PHOTO_SIZE = 84;
export const PHOTO_RING_WIDTH = 3;

/**
 * Inspringing van de naam en de functietitel.
 *
 * Het voorbeeld zet de naam 29 pt naar rechts ten opzichte van de
 * rechterkolom; op verzoek staat hij hier op 0, zodat naam, titel en inhoud
 * één lijn vormen. Zet hier 29 om de inspringing van het voorbeeld te volgen.
 */
export const HEADER_INDENT = 0;

/** Tekstvak van de linkerkolom. */
export const LEFT_COLUMN: Column = {
  x: SIDEBAR_PADDING,
  width: SIDEBAR_WIDTH - 2 * SIDEBAR_PADDING,
};

/** Tekstvak van de rechterkolom. */
export const RIGHT_COLUMN: Column = {
  x: SIDEBAR_WIDTH + COLUMN_GAP,
  width: A4.width - SIDEBAR_WIDTH - COLUMN_GAP - RIGHT_MARGIN,
};

/** De donkerblauwe band bovenaan een pagina. */
export function bandRect(height: number): Rect {
  return { x: 0, y: A4.height - height, width: A4.width, height };
}

/** De grijze kolom, vanaf de onderkant van de band tot de onderkant van de pagina. */
export function sidebarRect(bandHeight: number): Rect {
  return {
    x: 0,
    y: 0,
    width: SIDEBAR_WIDTH,
    height: A4.height - bandHeight,
  };
}

/** De foto, horizontaal gecentreerd in de zijbalk en verticaal in de band. */
export function photoBox(): PhotoBox {
  const bandBottom = A4.height - BAND_HEIGHT;
  return {
    x: (SIDEBAR_WIDTH - PHOTO_SIZE) / 2,
    y: bandBottom + (BAND_HEIGHT - PHOTO_SIZE) / 2,
    size: PHOTO_SIZE,
  };
}

/** Waar de naam en de functietitel in de band staan. */
export function headerText(): HeaderText {
  return {
    x: RIGHT_COLUMN.x + HEADER_INDENT,
    nameY: A4.height - 56,
    titleY: A4.height - 80,
  };
}

/** Eerste y waarop de kolommen beginnen. */
export function contentTop(): number {
  return A4.height - BAND_HEIGHT - 28;
}
