import type { ReactNode } from "react";

/** Both destinations are immediately discoverable, including on phones. */
export function PlayCardsGrid({
  telegramCard,
  browserCard,
}: {
  telegramCard: ReactNode;
  browserCard: ReactNode;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2" data-platform-options>
      <div className="grid min-w-0">{telegramCard}</div>
      <div className="grid min-w-0">{browserCard}</div>
    </div>
  );
}
