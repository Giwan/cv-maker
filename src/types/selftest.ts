export type JsRunner = (code: string) => Promise<unknown>;

export type Recorder = (naam: string, waarde: unknown) => void;
