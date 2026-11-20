/**
 * Transport tussen de webview en Deno.
 *
 * In de desktop-app staat `bindings` klaar (in-process). In een gewone browser
 * (ontwikkelen) gebruikt dezelfde code `POST /api`. Beide vervoeren hetzelfde
 * contract, dus de schermen hoeven niets te weten van het transport.
 */
(() => {
  "use strict";

  const encode = (value) => {
    if (value instanceof Uint8Array) {
      let binary = "";
      for (let index = 0; index < value.length; index += 0x8000) {
        binary += String.fromCharCode(...value.subarray(index, index + 0x8000));
      }
      return { __bytes: btoa(binary) };
    }
    if (Array.isArray(value)) return value.map(encode);
    if (value && typeof value === "object") {
      const result = {};
      for (const [key, item] of Object.entries(value)) {
        result[key] = encode(item);
      }
      return result;
    }
    return value;
  };

  const decode = (value) => {
    // Een echte Uint8Array (bijvoorbeeld als retourwaarde van de bridge) blijft
    // intact; alleen de `__bytes`-vorm wordt omgezet.
    if (value instanceof Uint8Array) return value;
    if (Array.isArray(value)) return value.map(decode);
    if (value && typeof value === "object") {
      if (typeof value.__bytes === "string") {
        const binary = atob(value.__bytes);
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index++) {
          bytes[index] = binary.charCodeAt(index);
        }
        return bytes;
      }
      const result = {};
      for (const [key, item] of Object.entries(value)) {
        result[key] = decode(item);
      }
      return result;
    }
    return value;
  };

  const bindings = globalThis.bindings;

  /**
   * Roept een handler aan via het transport dat beschikbaar is. Beide paden
   * coderen argumenten en decoderen resultaten op dezelfde manier, zodat een
   * `Uint8Array` ook over de JSON-bridge heen en weer komt.
   */
  const call = async (name, ...args) => {
    const encoded = args.map(encode);
    if (bindings) {
      return decode(await bindings[name](...encoded));
    }
    const response = await fetch("/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, args: encoded }),
    });
    const payload = await response.json().catch(() => null);
    if (!payload) throw new Error("De backend gaf geen antwoord.");
    if (!payload.ok) throw new Error(payload.error || "Onbekende fout.");
    return decode(payload.result);
  };

  globalThis.cv = {
    call,
    encode,
    decode,
    kind: bindings ? "bindings" : "http",
  };
})();
