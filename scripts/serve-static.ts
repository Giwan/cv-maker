import { assert, isEmpty, isPresent } from "../src/guards.ts";
import { HTTP_RESPONSE_TEXT, HTTP_STATUS } from "../src/constants/http.ts";
import { LOOPBACK_HOST } from "../src/constants/network.ts";
import {
  CACHE_CONTROL,
  HTTP_HEADER,
  INDEX_HTML_FILE,
} from "../src/constants/static-assets.ts";
import { loopbackHttpUrl } from "../src/network.ts";
import { staticContentTypeForPath } from "../src/static-assets.ts";

function requestFile(pathname: string): string {
  const relative = pathname.replace(/^\/+|\/+$/g, "");
  if (isEmpty(relative)) return INDEX_HTML_FILE;
  return relative.includes(".") ? relative : `${relative}/${INDEX_HTML_FILE}`;
}

async function resolveRequestPath(
  root: string,
  pathname: string,
): Promise<string | null> {
  const file = await Deno.realPath(`${root}/${requestFile(pathname)}`).catch(
    () => null,
  );
  if (!isPresent(file) || !file.startsWith(root)) return null;
  const stat = await Deno.stat(file).catch(() => null);
  return stat?.isFile ? file : null;
}

export async function serveStatic(
  directory: string | URL,
  port: number,
): Promise<Deno.HttpServer> {
  const root = await Deno.realPath(directory);
  const server = Deno.serve(
    { hostname: LOOPBACK_HOST, port },
    async (request) => {
      const file = await resolveRequestPath(
        root,
        new URL(request.url).pathname,
      );
      if (!isPresent(file)) {
        return new Response(HTTP_RESPONSE_TEXT.notFound, {
          status: HTTP_STATUS.notFound,
        });
      }
      const bytes = await Deno.readFile(file);
      return new Response(bytes, {
        headers: {
          [HTTP_HEADER.cacheControl]: CACHE_CONTROL.noStore,
          [HTTP_HEADER.contentType]: staticContentTypeForPath(file),
        },
      });
    },
  );
  console.log(
    `Serving ${directory} at ${
      loopbackHttpUrl(server.addr.port, "/")
    } - Ctrl+C to stop.`,
  );
  return server;
}

if (import.meta.main) {
  const [directory, portText] = Deno.args;
  assert(
    isPresent(directory),
    "Usage: deno run --allow-read --allow-net scripts/serve-static.ts <directory> [port]",
  );
  const port = isPresent(portText) ? Number(portText) : 8000;
  await serveStatic(directory, port);
}
