"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/client-error-report";

// Last-resort boundary for errors in the root layout. It replaces the whole document,
// so it can't rely on globals.css: inline styles only.
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? String(error.digest)
      : undefined;

  useEffect(() => {
    reportClientError("render_error", error, digest);
  }, [error, digest]);

  return (
    <html lang="en-AU">
      <body
        style={{
          margin: 0,
          fontFamily: "system-ui, sans-serif",
          background: "#ff9f1c",
          color: "#000",
        }}
      >
        <title>Something went wrong · Student Perks</title>
        <main style={{ maxWidth: 560, margin: "15vh auto", padding: 24 }}>
          <div
            style={{
              background: "#fff",
              border: "3px solid #000",
              borderRadius: 16,
              boxShadow: "6px 6px 0 #000",
              padding: 32,
            }}
          >
            <h1 style={{ margin: 0, fontSize: 32 }}>Something went wrong</h1>
            <p style={{ fontSize: 18, fontWeight: 600 }}>
              The error has been logged. Your saved list is safe.
            </p>
            {digest && (
              <p style={{ fontSize: 14, color: "#3b3b3b" }}>
                Reference: {digest}
              </p>
            )}
            <button
              type="button"
              onClick={() => retry()}
              style={{
                minHeight: 44,
                padding: "0 20px",
                fontSize: 16,
                fontWeight: 800,
                background: "#ff0055",
                color: "#fff",
                border: "3px solid #000",
                borderRadius: 12,
                boxShadow: "4px 4px 0 #000",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
