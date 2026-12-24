import type { AppLoadContext, EntryContext } from "react-router";
import {
  handleRequest as vercelHandleRequest,
  streamTimeout,
} from "@vercel/react-router/entry.server";

export { streamTimeout };

function applyPrivateLetterHeaders(
  request: Request,
  responseHeaders: Headers,
): void {
  const pathname = new URL(request.url).pathname
    .replace(/\/+$/, "")
    .toLowerCase();
  if (pathname === "/latters" || pathname === "/letters") {
    responseHeaders.set("X-Robots-Tag", "noindex, nofollow");
    responseHeaders.set("Cache-Control", "no-store, no-cache, must-revalidate");
  }
}

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  loadContext?: AppLoadContext,
) {
  applyPrivateLetterHeaders(request, responseHeaders);
  return vercelHandleRequest(
    request,
    responseStatusCode,
    responseHeaders,
    routerContext,
    loadContext,
  );
}
