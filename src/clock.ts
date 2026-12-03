import type { Clock } from "./types/clock.ts";

export const systemClock: Clock = {
  now: () => new Date(),
};
