import { useEffect, useRef } from "preact/hooks";

export function useMounted() {
  const mounted = useRef(true);
  useEffect(() => {
    return () => {
      mounted.current = false;
    };
  }, []);
  return mounted;
}
