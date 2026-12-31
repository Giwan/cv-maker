import { assert } from "./assert.ts";

const STYLES = new URL("../src/ui/app-styles.css", import.meta.url);

function zLayer(css: string, name: string): number {
  const match = css.match(new RegExp(`--z-${name}:\\s*(\\d+);`));
  if (!match) throw new Error(`--z-${name} ontbreekt`);
  return Number(match[1]);
}

Deno.test("de topbalk ligt onder lades en dialogen gebruiken de top layer", async () => {
  const css = await Deno.readTextFile(STYLES);
  const topbar = zLayer(css, "topbar");
  assert(topbar > zLayer(css, "preview-rail"), "topbalk onder de preview");
  for (const above of ["scrim", "drawer"]) {
    assert(topbar < zLayer(css, above), `topbalk boven ${above}`);
  }
  assert(
    /\.app-topbar \{[^}]*z-index: var\(--z-topbar\)/.test(css),
    "de topbalk gebruikt --z-topbar",
  );
  assert(css.includes("dialog.dialog::backdrop"));
  assert(!css.includes("--z-dialog"));
});
