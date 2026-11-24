(() => {
  "use strict";

  const { BYTES_KEY } = globalThis.cvConstants;

  const CHUNK = 0x8000;

  const isRecord = (value) =>
    value !== null && typeof value === "object" && !Array.isArray(value);

  const encode = (value) => {
    if (value instanceof Uint8Array) {
      let binary = "";
      for (let index = 0; index < value.length; index += CHUNK) {
        binary += String.fromCharCode(...value.subarray(index, index + CHUNK));
      }
      return { [BYTES_KEY]: btoa(binary) };
    }
    if (Array.isArray(value)) return value.map(encode);
    if (isRecord(value)) {
      const result = {};
      for (const [key, item] of Object.entries(value)) {
        result[key] = encode(item);
      }
      return result;
    }
    return value;
  };

  const decode = (value) => {
    if (value instanceof Uint8Array) return value;
    if (Array.isArray(value)) return value.map(decode);
    if (isRecord(value)) {
      if (typeof value[BYTES_KEY] === "string") {
        const binary = atob(value[BYTES_KEY]);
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
