import { home } from "@/content/home";
import { Icon } from "@/icons";

export interface FaqEntry {
  question: string;
  answer: string;
}

const DEFAULT_HOME_FAQS: readonly FaqEntry[] = home.faq.map((item) => ({
  question: item.q,
  answer: item.a,
}));

/**
 * Shared Concrete Poster FAQ accordion with consistent 44px+ hit targets,
 * native exclusive `<details name>`, and GA4/GTM click telemetry on every page.
 */
export function Faq({
  items = DEFAULT_HOME_FAQS,
  groupName = "faq",
  compact = false,
}: {
  items?: readonly FaqEntry[];
  groupName?: string;
  compact?: boolean;
}) {
  return (
    <div className="faq-stack">
      {items.map((item) => (
        <details
          key={item.question}
          name={groupName}
          className="faq-disclosure group"
        >
          <summary
            data-analytics-category="faq"
            data-analytics-label={item.question}
            className={`faq-question flex cursor-pointer list-none items-center justify-between gap-4 text-fg marker:hidden ${
              compact ? "min-h-14" : "min-h-16"
            }`}
          >
            {compact ? (
              <span className="text-body-sm font-medium">{item.question}</span>
            ) : (
              item.question
            )}
            <span
              aria-hidden="true"
              className="faq-plus-icon grid size-8 shrink-0 place-items-center rounded-full border border-line bg-surface text-fg-muted transition-transform group-open:rotate-45 group-open:border-mint-border group-open:bg-mint-tint group-open:text-fg-win"
            >
              <Icon name="plus" size={compact ? 16 : 18} />
            </span>
          </summary>
          <p
            className={`faq-answer ${
              compact ? "pb-4 text-body-sm" : "pb-5 text-body"
            } pt-1 text-fg-muted`}
          >
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  );
}
