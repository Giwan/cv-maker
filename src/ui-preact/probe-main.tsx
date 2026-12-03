import { render } from "preact";
import { PROBE_ROOT_ID } from "../constants/probe.ts";
import { assert, isPresent } from "../guards.ts";
import { ProbeApp } from "./probe-app.tsx";

function probeRoot(): HTMLElement {
  const root = document.getElementById(PROBE_ROOT_ID);
  assert(isPresent(root), "De probe-root ontbreekt.");
  return root;
}

function bootProbe(): void {
  render(<ProbeApp />, probeRoot());
}

bootProbe();
