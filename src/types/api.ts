/** Eén aanroep van de browser-dev-API (`POST /api`). */
export interface ApiCall {
  name: string;
  args: unknown[];
}
