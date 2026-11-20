/** Hulptypes voor de rooktest in de webview. */

/** Voert JavaScript uit in de webview en levert het resultaat terug. */
export type JsRunner = (code: string) => Promise<unknown>;

/** Legt één gemeten waarde vast onder een naam. */
export type Recorder = (naam: string, waarde: unknown) => void;
