export const availableQuest = {
  enabled: true, accepting_enrollments: true, enrolled: false, target: 3, progress: 0,
  state: 'available', reward_key: null,
  rewards: [
    { key: 'xp_250', probability_percent: 60 },
    { key: 'boost_24h', probability_percent: 30 },
    { key: 'border_gold', probability_percent: 10 },
  ],
};

export const weeklyTournament = {
  enabled: true, started: true, seconds_to_start: 0, seconds_left: 280000,
  prize_pool_gram: 1000, prizes_gram: [300, 200, 150, 100, 80, 34, 34, 34, 34, 34],
  rules: { score: { win: 3, draw: 1, loss: 0 }, min_plies: 20, max_games_per_opponent: 3, max_games_per_day: 15, min_games_to_place: 5, min_account_age_days: 3 },
  players: 12,
  standings: [1, 2, 3, 4, 5].map(rank => ({ rank, name: `Player${rank}`, score: 30 - rank * 3, wins: 10 - rank, games: 12, prize_gram: [300, 200, 150, 100, 80][rank - 1], is_me: false })),
  me: { rank: 4, score: 18, games: 12, wins: 6, games_to_place: 0 },
};

export const dailyChallenge = {
  date: '2026-12-30',
  already_solved: false,
  id: 42,
  title: 'Back-Rank Mate',
  stage: 1,
  stage_name: 'Foundations',
  theme: 'back_rank',
  difficulty: 1,
  description: 'Find the forcing rook checkmate on the back rank.',
  xp_reward: 50,
  move_count: 1,
};
