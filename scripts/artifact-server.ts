import { arrayBufferFromBytes } from "../src/binary.ts";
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
  assert(!hasPathTraversal(target), "Unsafe artifact path.");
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
    return new Response(arrayBufferFromBytes(bytes), {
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
    `${url} returned status ${response.status} instead of ${HTTP_STATUS.ok}.`,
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
    "The test server did not receive a port.",
  );
  try {
    await usePort(address.port);
  } finally {
    await server.shutdown();
  }
}
