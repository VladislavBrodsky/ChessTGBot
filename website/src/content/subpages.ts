import { LARGEST_LOBBY_PRESET, MATCH_RULES } from "@/lib/config";

const STAKE_RANGE = `${MATCH_RULES.minStakeUsdt} to ${LARGEST_LOBBY_PRESET.toLocaleString("en-US")} USDT`;

export const PLAY_FAQS = [
  {
    question: "How do I start playing chess inside Telegram?",
    answer:
      "Tap 'Play in Telegram' to open the Web3Chess Mini App inside Telegram. You are instantly authenticated with your Telegram handle—no passwords, no app store downloads, and no registration forms required.",
  },
  {
    question: "Can I play on desktop web browsers without Telegram?",
    answer:
      "Yes. Tap 'Play in browser' to launch the full Web3Chess web arena in Chrome, Safari, Firefox, or Brave. You can log in via Telegram Web or practice against Free Coach anonymously.",
  },
  {
    question: "Is Web3Chess free to play?",
    answer:
      "Free Coach games and 100 tactical puzzle levels in the Academy are free. In a wagered match against another player, each person stakes at least 1 USDT.",
  },
  {
    question: "How do I challenge a friend to a chess game on Telegram?",
    answer:
      "Inside the app, tap 'Play Friend', choose a time control and USDT stake, and create an invitation link. Share it in a Telegram chat. Your friend reviews and accepts the same stake before joining.",
  },
] as const;

export const HOW_IT_WORKS_FAQS = [
  {
    question: "Can I play chess inside Telegram without another download?",
    answer:
      "Yes. Web3Chess launches directly inside Telegram as a lightweight Mini App. Tap Play in chat and the full interactive board opens instantly with your Telegram profile — no separate app to install and zero password friction.",
  },
  {
    question: "Can I practise chess for free?",
    answer: `Yes. Interactive board vision puzzles, opening trainers, and Free Coach games are 100% free with unlimited games. Real-money player matches use optional USDT stakes starting from ${MATCH_RULES.minStakeUsdt} USDT.`,
  },
  {
    question: "How do I play chess with a friend?",
    answer:
      "Open the game lobby and tap Create Invite Link, then share it directly in any Telegram chat. Your friend taps the link to enter the match table with matching stakes and real-time synchronized clocks.",
  },
  {
    question: "Can I play on a computer?",
    answer:
      "Yes. Play on any desktop browser using Telegram Web authentication, or scan the desktop QR code with your mobile camera to launch the board immediately.",
  },
] as const;

export const WAGERS_FAQS = [
  {
    question: "Is playing chess for real money legal?",
    answer:
      "Rules for real-money chess vary by location. Check the platform's eligibility terms and the requirements that apply where you live before joining a USDT match.",
  },
  {
    question: "How do USDT match stakes and 95% pot payouts work?",
    answer: `Both players commit equal USDT stakes from their app balances before play. The lobby offers presets from ${STAKE_RANGE} or a custom amount, and a friend challenge takes any stake from ${MATCH_RULES.minStakeUsdt} USDT, up to your balance. In decided matches, 95% of the combined pot is credited to the winner's app balance (+90% net gain on the winner's stake).`,
  },
  {
    question: "What happens if a match ends in a draw or stalemate?",
    answer:
      "In decided draws (by stalemate, threefold repetition, 50-move rule, or mutual agreement), both players receive 100% of their staked capital returned to their balance. There is zero house fee deduction on drawn matches.",
  },
  {
    question: "How fast are crypto withdrawals on TON rails?",
    answer:
      "Withdrawal timing depends on processing and network confirmation. Follow the status in Wallet; eligible requests may require a confirmation step in the Telegram bot before payout.",
  },
  {
    question: "Can I practice for free before wagering real stakes?",
    answer:
      "Yes. The Web3Chess Academy offers 100 tactical puzzle levels and unlimited practice matches against Free Coach, a computer opponent with three levels (Easy, Medium, and Hard), completely free with zero deposit requirement.",
  },
] as const;

export const ACADEMY_FAQS = [
  {
    question: "Are all 100 tactical puzzles completely free?",
    answer:
      "Yes. The entire 100-level Academy tactical curriculum is 100% free with zero paywalls, timers, or subscription requirements. You can solve puzzles at your own pace with instant move-validation feedback.",
  },
  {
    question: "Can I practice unlimited games against the computer?",
    answer:
      "Yes. Both the Telegram Mini App and the desktop web client include Free Coach, a computer opponent with three levels: Easy, Medium, and Hard. Practice needs zero stakes or deposit. After any game, a free review runs the Stockfish engine on your own device to check your moves.",
  },
  {
    question: "How do chess puzzles help improve blitz and speed chess?",
    answer:
      "Pattern recognition is the foundation of speed chess. Solving tactical puzzles ingrains common forks, pins, skewers, back-rank mates, and deflection patterns into intuition, allowing you to calculate winning tactics in seconds during time scrambles.",
  },
  {
    question: "Do I need to download an app or register an account?",
    answer:
      "No. You can solve puzzles directly on this website, or launch the Telegram Mini App with one tap using your existing Telegram account—zero downloads, zero passwords, and zero friction.",
  },
] as const;

export const RULES_FAQS = [
  {
    question: "How does checkmate work in chess?",
    answer:
      "Checkmate occurs when a player's king is under direct attack (in check) and there are no legal moves to escape. Escape options are: moving the king to an unattacked square, capturing the attacking piece, or blocking the attack with another piece. If none are possible, it is checkmate and the game immediately ends in victory.",
  },
  {
    question: "How does stalemate work in chess?",
    answer:
      "Stalemate occurs when the player whose turn it is to move is NOT in check, but has zero legal moves remaining anywhere on the board. Stalemate immediately ends the game in a draw (half a point for each player), regardless of how many pieces the opponent still has.",
  },
  {
    question: "How do you castle in chess?",
    answer:
      "Castling is a special move where the king moves two squares toward a rook, and the rook hops over to the square the king skipped. Requirements: neither piece has moved yet, all squares between them are empty, the king is not in check, and the king does not pass through or land on an attacked square.",
  },
  {
    question: "How does en passant work in chess?",
    answer:
      "En passant ('in passing') allows a pawn to capture an enemy pawn that moves forward two squares from its starting square, landing adjacent to yours. You capture it diagonally as if it had only moved forward one square. The capture must be made on the very next turn, or the right to capture en passant is permanently lost.",
  },
  {
    question: "What happens when a chess clock runs out?",
    answer:
      "When a player's clock reaches 0:00 (called 'flagging'), they lose the match on time—provided the opponent has sufficient material to deliver checkmate. If the opponent has insufficient material (such as a bare king or king and knight), the game ends in a draw according to FIDE Article 6.9.",
  },
] as const;

export const FAIR_PLAY_FAQS = [
  {
    question: "How does Web3Chess validate legal chess moves?",
    answer:
      "Every move is sent to the backend, which checks it against the current position with a chess rules library before applying it. Client WebViews only render display boards—no client code can modify pieces, execute illegal moves, or manipulate clock state.",
  },
  {
    question: "How does Web3Chess handle chess bots and external engines?",
    answer:
      "Engines, bots, and outside help are banned in real matches. There is no automated engine detection today: server validation proves a move is legal, not that it was unaided. The automatic wager queue excludes same-account, same-IP, direct-referral and recent-opponent pairings. Friend invitations are a separate chosen-opponent flow. If you suspect an opponent, report the game so it can be reviewed.",
  },
  {
    question: "What happens if a player disconnects during a match?",
    answer:
      "The server keeps both clocks, with no lag compensation and no pause for a dropped connection. If a player disconnects, their clock continues ticking down. If they reconnect before time expires, the match resumes from the current position. If their clock reaches 0:00, the game ends on time: a loss, or a draw if the opponent has too little material to checkmate.",
  },
  {
    question: "How do I report suspected cheating or unfair play?",
    answer:
      "Note the match ID and contact platform support directly via the Telegram bot. The server stores the full move list and result of every finished game, so a reported game can be reviewed move by move.",
  },
] as const;

export const REFERRALS_FAQS = [
  {
    question: "How does the 6-tier 2% referral pool work?",
    answer:
      "In every decided USDT wager match, 2% of the combined pot goes to the referral pool (0.80% Tier 1 direct invites, 0.45% Tier 2 circle rivals, and 0.75% across Tiers 3–6). Drawn matches have a 0% house fee and generate no referral allocation.",
  },
  {
    question: "When are referral rewards credited?",
    answer:
      "Referral shares credit to your in-app platform balance after a qualifying decided match finishes. Platform balances are separate from your personal wallet; withdrawals require a bot-chat confirmation step.",
  },
  {
    question: "Can I play wager matches against friends I invited?",
    answer:
      "The automatic wager matchmaking queue excludes direct referrals, same-account, same-IP, and recent-opponent pairings to discourage collusion. You can always send a separate chosen-opponent friend invite or practise free together.",
  },
  {
    question: "How do I share my personal referral link?",
    answer:
      "Open Web3Chess in Telegram, tap Invite / Referrals, and copy your unique link. Any new player who launches the bot from your link is attached to your network automatically without passwords or forms.",
  },
] as const;
