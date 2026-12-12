import type { Instrumentation } from "next";
import { describeError, logEvent } from "./lib/log";

// Every server-side error (render, route handler, action) becomes one JSON line in Vercel's logs.
// Request headers are deliberately not logged: they can carry cookies and IPs.
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context,
) => {
  logEvent("error", "server_error", {
    ...describeError(err),
    method: request.method,
    path: request.path.split("?")[0],
    routePath: context.routePath,
    routeType: context.routeType,
    renderSource: "renderSource" in context ? context.renderSource : undefined,
  });
};
