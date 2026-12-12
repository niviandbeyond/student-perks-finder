import { reportClientError } from "./lib/client-error-report";

// Runs before the app becomes interactive: catch anything that escapes React.
try {
  window.addEventListener("error", (e) => {
    // Ignore errors thrown by browser extensions (e.g. wallet extensions), not our code.
    if (e.filename && !e.filename.startsWith(location.origin)) return;
    reportClientError("window_error", e.error ?? e.message);
  });
  window.addEventListener("unhandledrejection", (e) =>
    reportClientError("unhandled_rejection", e.reason),
  );
} catch {
  // Monitoring must never break the page.
}
