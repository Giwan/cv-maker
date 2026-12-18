import { useRef } from "preact/hooks";

export function useCurrent<T>(value: T) {
  const current = useRef(value);
  current.current = value;
  return current;
}
