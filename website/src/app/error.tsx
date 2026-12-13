"use client";

import { useEffect } from "react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Card } from "@/components/ui/Card";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/icons";

/** Segment error boundary. In this Next release the recovery callback is `retry` (not `reset`). */
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div>
      <Nav />
      <main id="main" className="shell-prose flex min-h-[65vh] flex-col items-center justify-center py-14 text-center">
        <Card className="bento-canopy flex w-full max-w-lg flex-col items-center gap-5 border border-line">
          <DuotoneIcon name="clock" tone="accent" size="lg" />
          <h1 className="poster text-heading-xl text-fg">That move didn’t land</h1>
          <p className="max-w-[44ch] text-body sm:text-lead text-fg-muted">
            Something went wrong while loading this page. Try again, or head back to the start.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" onClick={() => retry()}>
              Try again
              <Icon name="arrow-counter-clockwise" size={18} />
            </Button>
            <ButtonLink href="/" variant="secondary" size="lg">
              Back to the website
            </ButtonLink>
          </div>
          {error.digest && (
            <p className="font-mono text-caption text-fg-muted">Reference: {error.digest}</p>
          )}
        </Card>
      </main>
      <Footer />
    </div>
  );
}
