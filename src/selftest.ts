/**
 * Rooktest voor de desktop-webview. Alleen actief als `CV_SELFTEST=1` bij het
 * starten. Bewijst dat de bindings, de wizard en het afsluitscherm werken in de
 * echte webview — iets wat een headless browser niet kan aantonen.
 *
 * `executeJs` levert alleen eenvoudige waarden terug (geen promises), dus elke
 * stap is een eigen aanroep met een korte wachttijd ertussen.
 */

import type { BrowserWindow } from "./desktop.ts";
import { clearConcept, loadConcept } from "./session.ts";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function runSmokeTest(win: BrowserWindow): Promise<void> {
  const stappen: Array<[string, unknown]> = [];
  const step = (naam: string, waarde: unknown) => {
    stappen.push([naam, waarde]);
  };

  const js = async (code: string): Promise<unknown> => {
    try {
      const result = await win.executeJs(code);
      if (result && typeof result === "object" && "ok" in result) {
        const wrapped = result as { ok: boolean; value?: unknown };
        return wrapped.ok ? wrapped.value : `fout: ${String(wrapped.value)}`;
      }
      return result;
    } catch (error) {
      return `fout: ${error instanceof Error ? error.message : String(error)}`;
    }
  };

  try {
    for (let poging = 0; poging < 60; poging++) {
      const klaar = await js(`!!document.querySelector(".wizard-nav")`);
      if (klaar === true) break;
      await sleep(200);
    }

    step("transport", await js(`typeof globalThis.bindings`));
    step(
      "titel",
      await js(`document.querySelector(".screen-title")?.textContent ?? null`),
    );

    await js(`(() => {
      const veld = document.querySelector("#veld-basics-name");
      if (!veld) return false;
      veld.value = "Selftest Persoon";
      veld.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    })()`);
    await sleep(1000);
    step(
      "naam ingevuld",
      await js(`document.querySelector("#veld-basics-name")?.value ?? null`),
    );

    await js(`document.querySelector(".wizard-nav .filled-button")?.click()`);
    await sleep(800);
    step(
      "titel na volgende",
      await js(`document.querySelector(".screen-title")?.textContent ?? null`),
    );

    await js(`globalThis.cvShutdown?.()`);
    await sleep(600);
    step(
      "afsluitscherm",
      await js(`document.querySelector(".screen-title")?.textContent ?? null`),
    );
    step(
      "afsluitknoppen",
      await js(
        `JSON.stringify([...document.querySelectorAll(".actions button")].map((b) => b.textContent))`,
      ),
    );

    await js(
      `[...document.querySelectorAll("button")].find((b) => b.textContent.includes("Terug"))?.click()`,
    );
    await sleep(600);
    step(
      "na terug",
      await js(`document.querySelector(".screen-title")?.textContent ?? null`),
    );

    // Door naar de laatste stap: de preview met een echte PDF in een iframe.
    for (let i = 0; i < 8; i++) {
      const titel = String(
        await js(`document.querySelector(".screen-title")?.textContent ?? ""`),
      );
      if (titel.includes("Controleer")) break;
      await js(`document.querySelector(".wizard-nav .filled-button")?.click()`);
      await sleep(500);
    }
    await sleep(1500);
    step(
      "preview",
      await js(`document.querySelector(".screen-title")?.textContent ?? null`),
    );
    step(
      "melding",
      await js(
        `document.querySelector(".notice")?.textContent?.trim() ?? null`,
      ),
    );
    step(
      "pdf in iframe",
      await js(`(() => {
        const frame = document.querySelector("iframe");
        if (!frame) return "geen iframe";
        const src = frame.getAttribute("src") ?? "";
        let inhoud = "onbekend";
        try {
          inhoud = String(frame.contentDocument?.contentType ?? "geen contentDocument");
        } catch (error) {
          inhoud = "niet toegankelijk";
        }
        return JSON.stringify({ src: src.slice(0, 5), inhoud });
      })()`),
    );
  } finally {
    // Alleen opruimen wat deze test zelf heeft aangemaakt; bestaand werk van
    // een ontwikkelaar blijft staan.
    try {
      const concept = await loadConcept();
      if (concept?.answers?.["basics.name"] === "Selftest Persoon") {
        await clearConcept();
      }
    } catch {
      // Opruimen is best effort.
    }
    console.log(
      "SELFTEST",
      JSON.stringify(Object.fromEntries(stappen), null, 2),
    );
  }
}
