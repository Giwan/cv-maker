import { HTTP_RESPONSE_TEXT, HTTP_STATUS } from "../src/constants/http.ts";
import { LOOPBACK_HOST } from "../src/constants/network.ts";
import {
  HTTP_HEADER,
  INDEX_HTML_FILE,
} from "../src/constants/static-assets.ts";
import { assert, isEmpty, isPresent } from "../src/guards.ts";
import { hasPathTraversal } from "../src/paths.ts";
import { staticContentTypeForPath } from "../src/static-assets.ts";

export function artifactPath(pathname: string, projectBase: string): string {
  const withoutProjectBase = pathname.startsWith(projectBase)
    ? pathname.slice(projectBase.length)
    : pathname.replace(/^\/+/, "");
  const target = isEmpty(withoutProjectBase) || withoutProjectBase.endsWith("/")
    ? `${withoutProjectBase}${INDEX_HTML_FILE}`
    : withoutProjectBase;
  assert(!hasPathTraversal(target), "Onveilig artifactpad.");
  return target;
}

export async function serveArtifact(
  root: URL,
  projectBase: string,
  request: Request,
): Promise<Response> {
  const path = artifactPath(new URL(request.url).pathname, projectBase);
  try {
    const bytes = await Deno.readFile(new URL(path, root));
    return new Response(bytes.buffer as ArrayBuffer, {
      headers: { [HTTP_HEADER.contentType]: staticContentTypeForPath(path) },
    });
  } catch {
    return new Response(HTTP_RESPONSE_TEXT.notFound, {
      status: HTTP_STATUS.notFound,
    });
  }
}

export async function assertOk(url: string): Promise<void> {
  const response = await fetch(url);
  assert(
    Object.is(response.status, HTTP_STATUS.ok),
    `${url} gaf status ${response.status} in plaats van ${HTTP_STATUS.ok}.`,
  );
  await response.arrayBuffer();
}

export async function withArtifactServer(
  root: URL,
  projectBase: string,
  usePort: (port: number) => Promise<void>,
): Promise<void> {
  const server = Deno.serve(
    { hostname: LOOPBACK_HOST, port: 0 },
    (request) => serveArtifact(root, projectBase, request),
  );
  const address = server.addr;
  assert(
    isPresent(address) && "port" in address,
    "De testserver heeft geen poort.",
  );
  try {
    await usePort(address.port);
  } finally {
    await server.shutdown();
  }
}
