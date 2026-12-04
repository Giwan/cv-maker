import { decodeValue, encodeValue } from "../../transport/encoding.ts";

export function codecBinding<Args extends unknown[], Result>(
  binding: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return async (...args) => {
    const invoke = binding as (...args: unknown[]) => Promise<unknown>;
    const result = await invoke(...args.map(encodeValue));
    return decodeValue(result) as Result;
  };
}
