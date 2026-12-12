"use client";

import { useEffect } from "react";
import { Button, ButtonLink, Panel } from "@/components/ui";
import { reportClientError } from "@/lib/client-error-report";

// Catches render errors below the root layout, reports them, and offers a way back.
export default function Error({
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
    <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 py-20">
      <Panel className="p-8 text-center">
        <h1 className="font-display text-5xl tracking-wide">Something broke</h1>
        <p className="mt-3 text-lg font-semibold">
          This page hit an error. It&apos;s been logged so we can fix it. Your
          saved list is safe.
        </p>
        {digest && (
          <p className="text-soft mt-2 text-sm">Reference: {digest}</p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button tone="pink" size="lg" onClick={() => retry()}>
            Try again
          </Button>
          <ButtonLink href="/" size="lg">
            Home
          </ButtonLink>
        </div>
      </Panel>
    </main>
  );
}
