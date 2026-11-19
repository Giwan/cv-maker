const HOMEPAGE = `<!doctype html>
<html lang="nl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CV-maker PoC</title>
  <style>
    :root { color-scheme: light dark; }
    body {
      font-family: system-ui, sans-serif;
      max-width: 32rem;
      margin: 4rem auto;
      padding: 0 1.5rem;
      line-height: 1.5;
    }
    h1 { font-size: 1.5rem; margin: 0 0 1.5rem; }
    label { display: block; margin-top: 1rem; font-weight: 600; }
    input {
      width: 100%;
      box-sizing: border-box;
      padding: 0.5rem;
      font-size: 1rem;
      border: 1px solid #999;
      border-radius: 0.375rem;
    }
    button {
      margin-top: 1.5rem;
      padding: 0.6rem 1.2rem;
      font-size: 1rem;
      cursor: pointer;
      border: 0;
      border-radius: 0.375rem;
      background: #1e40af;
      color: #fff;
    }
    #bevestiging { margin-top: 1.5rem; font-weight: 600; min-height: 1.5rem; }
  </style>
</head>
<body>
  <h1>CV-maker PoC</h1>
  <form id="form">
    <label for="naam">Naam</label>
    <input id="naam" name="naam" required autocomplete="name" />

    <label for="telefoonnummer">Telefoonnummer</label>
    <input id="telefoonnummer" name="telefoonnummer" required autocomplete="tel" />

    <button type="submit">Volgende</button>
  </form>

  <p id="bevestiging" role="status" aria-live="polite"></p>

  <script>
    const form = document.getElementById("form");
    const bevestiging = document.getElementById("bevestiging");

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const invoer = Object.fromEntries(new FormData(form));

      try {
        const response = await fetch("/api/check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(invoer),
        });
        const resultaat = await response.json();
        bevestiging.textContent = resultaat.ok
          ? 'Bevestigd: backend ontving "' + resultaat.ontvangen + '".'
          : "De backend gaf een fout terug.";
      } catch {
        bevestiging.textContent = "De backend is niet bereikbaar.";
      }
    });
  </script>
</body>
</html>`;

Deno.serve(async (req) => {
  const url = new URL(req.url);

  if (req.method === "POST" && url.pathname === "/api/check") {
    const { naam } = await req.json();
    return Response.json({ ok: true, ontvangen: naam });
  }

  return new Response(HOMEPAGE, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
});
