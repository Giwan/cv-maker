/** Naamgeving van exportbestanden. */

/** Maakt van een vrije tekst een veilige bestandsnaam (max 80 tekens). */
export function safeFileName(value: unknown): string {
  const name = String(value ?? "").trim() || "CV";
  return name.replace(/[\\/:*?"<>|]/g, "-").slice(0, 80);
}

/** Tijdstempel `JJJJ-MM-DD UUmm`, bruikbaar in bestandsnamen. */
export function timestamp(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${
    pad(now.getDate())
  } ${pad(now.getHours())}${pad(now.getMinutes())}`;
}
