import { Icon, type IconName } from "@/icons";

interface RuleItem {
  number: string;
  title: string;
  icon: IconName;
  rule: string;
  detail: string;
}

const RULES: RuleItem[] = [
  {
    number: "01",
    title: "Monochrome Brand Lockup",
    icon: "crown-simple",
    rule: "Barlow Condensed 700 + Onest 400",
    detail: "Black on light surfaces and white on dark ink so the wordmark stays legible across every feed.",
  },
  {
    number: "02",
    title: "Contextual Chess Iconography",
    icon: "strategy",
    rule: "Topic-matched vector icons",
    detail: "Pair each card with a relevant symbol: clocks for blitz, shields for fair play, and targets for tactics.",
  },
  {
    number: "03",
    title: "Concise Three-Line Proof",
    icon: "check-circle",
    rule: "Three scannable facts",
    detail: "Keep bullet items short and factual on a single line so mobile readers grasp the message at a glance.",
  },
  {
    number: "04",
    title: "Transparent 3D & Board Assets",
    icon: "sparkle",
    rule: "Sculptures & 8×8 FEN diagrams",
    detail: "Render porcelain 3D sculptures and legal FEN chessboards directly against warm canvas, paper, or dark ink.",
  },
  {
    number: "05",
    title: "Clear Action & Domain Bar",
    icon: "paper-plane-tilt",
    rule: "Action button + domain pill",
    detail: "Pair a clear call-to-action pill with the mint web3chess.online badge at the bottom of every graphic.",
  },
  {
    number: "06",
    title: "Crisp Display Typography",
    icon: "target",
    rule: "Balanced uppercase hooks",
    detail: "Keep display headlines punchy without trailing periods, and wrap key words in *asterisks* for mint highlights.",
  },
  {
    number: "07",
    title: "Four Social Aspect Ratios",
    icon: "device-mobile",
    rule: "Square, Portrait, Wide, and Story",
    detail: "Export the same layout across 1:1 feeds, 4:5 portrait posts, 16:9 wide banners, and 9:16 vertical stories.",
  },
];

export function CanvasStyleGuide() {
  return (
    <section id="style-guide" className="w-full flex flex-col gap-6" aria-labelledby="styleguide-heading">
      <div className="flex flex-col gap-1 border-b border-line pb-4">
        <span className="eyebrow text-fg-muted">DESIGN SYSTEM</span>
        <h2 id="styleguide-heading" className="editorial-title mt-2 text-fg">
          Brand Canvas Design Guidelines
        </h2>
        <p className="text-body-sm text-fg-muted max-w-[56ch] mt-1">
          How every exported graphic stays consistent, readable, and sharp across desktop and mobile feeds.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {RULES.map((rule) => (
          <div
            key={rule.number}
            className="bg-surface border border-line rounded-card p-6 flex flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-overline text-fg-muted font-bold">
                  PRINCIPLE {rule.number}
                </span>
                <div className="w-8 h-8 rounded-control bg-wash border border-line flex items-center justify-center text-fg">
                  <Icon name={rule.icon} size={16} />
                </div>
              </div>

              <h3 className="text-title font-bold text-fg">
                {rule.title}
              </h3>

              <div className="text-caption font-semibold border border-mint-border bg-mint-tint text-fg-win px-2.5 py-1 rounded-control w-fit">
                {rule.rule}
              </div>

              <p className="text-caption text-fg-muted leading-relaxed">
                {rule.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
