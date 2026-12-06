"use client";

import { ErrorState, Button } from "@proximart/ui";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

/**
 * Route-level error boundary. It logs the event (analytics shim), shows what
 * happened, what to do, and a retry that re-renders the segment.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    track({ name: "error_shown", surface: "route", code: error.digest });
  }, [error]);

  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md">
        <ErrorState
          title="This screen did not load"
          description="Something failed while rendering. You can retry — if it keeps happening, the details below help support find it."
          onRetry={reset}
          retryLabel="Retry"
          reference={error.digest}
          secondaryAction={
            <Button variant="ghost" size="sm" onClick={() => router.push("/")}>
              Go to home
            </Button>
          }
        />
      </div>
    </main>
  );
}
