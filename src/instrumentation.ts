import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  // Loaded only here: it uses Node, which the other runtime does not have.
  (await import("./instrumentation-node")).checkSettings();
}

/** One line per server error, easy for a log service to collect. */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  // The path can hold a private link token, so only the route pattern is logged.
  console.error(
    JSON.stringify({
      level: "error",
      // Without the values of a failed query; see db/client.ts.
      message: (error instanceof Error ? error.message : String(error)).split("\nparams:")[0],
      method: request.method,
      route: context.routePath,
    }),
  );
};
