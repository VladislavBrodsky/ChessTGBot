import { translatorFor as mockTranslatorFor } from './testUtils/messagesMock';
import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import ReferralDashboard from '@/components/ReferralDashboard';

jest.mock('next-intl', () => ({ useLocale: () => 'en', useTranslations: (namespace: string) => mockTranslatorFor(namespace) }));
jest.mock('next/link', () => ({ __esModule: true, default: ({ children, ...props }: any) => <a {...props}>{children}</a> }));
jest.mock('@/context/UserContext', () => ({ useUser: () => ({ stats: { referral_code: 'abc123', bot_username: 'chess_bot' }, syncStats: jest.fn() }) }));
jest.mock('@/context/ReducedMotionContext', () => ({ useReducedMotionPreference: () => ({ reducedMotion: true }) }));
jest.mock('@/hooks/useAnimationsEnabled', () => ({ useAnimationsEnabled: () => false }));
jest.mock('@/lib/telegram', () => ({ telegramHaptic: jest.fn() }));
jest.mock('@/lib/clipboard', () => ({ copyToClipboard: jest.fn().mockResolvedValue(true) }));
jest.mock('@/lib/invitations', () => ({ mainMiniAppLink: (bot: string, param: string) => `https://t.me/${bot}?startapp=${param}`, shareInvitation: jest.fn() }));

let mockData: Record<string, unknown> | undefined;
let mockLoading = false;
let mockError: unknown;
jest.mock('@/hooks/useSWRFetch', () => ({
  useSWRFetch: () => ({ data: mockData, error: mockError, isLoading: mockLoading, mutate: jest.fn() }),
}));

const stats = {
  total_referrals: 3,
  activated_referrals: 2,
  active_referrals: 2,
  total_earnings_usdt: 1.25,
  earnings_chart: [],
  qualifying_min_moves: 10,
  gram_rewards_nano: '1000000000',
  gram_rewarded_referrals: 1,
};

beforeEach(() => {
  mockData = { ...stats };
  mockLoading = false;
  mockError = undefined;
});

it('shows earnings as a short dollar value with no wrapping unit or dangling separator', () => {
  render(<ReferralDashboard />);
  expect(screen.getByText('$1.25')).toBeVisible();
  expect(screen.getByText('Earnings')).toBeVisible();
  expect(screen.queryByText(/Earnings\s*·/)).not.toBeInTheDocument();
});

it('defaults to qualification rules for new players and lays rules out as numbered steps', () => {
  mockData = { ...stats, total_referrals: 0, active_referrals: 0, activated_referrals: 0 };
  render(<ReferralDashboard />);
  const card = screen.getByRole('heading', { name: 'Earn 1 GRAM per qualified friend' }).closest('div[class*="space-y-3"]') as HTMLElement;
  const steps = within(card).getAllByRole('listitem');
  expect(steps.map(step => step.textContent)).toEqual([
    'Join through your link',
    'Deposit USDTRequired for the 1 GRAM reward',
    'Complete 3 human wager matchesEach qualifying match needs at least 10 individual moves.',
  ]);
  expect(within(card).getByText('The reward is credited once, after qualification.')).toBeVisible();
  expect(within(card).getByText('Your friend needs to')).toBeVisible();
});

it('summarises what has been earned and how many friends qualified in the unified scoreboard', () => {
  const { rerender } = render(<ReferralDashboard />);
  expect(screen.getByText('Earned')).toBeVisible();
  expect(screen.getByText('1 GRAM')).toBeVisible();
  expect(screen.getByText('1 friend qualified')).toBeVisible();
  mockData = { ...stats, gram_rewarded_referrals: 3, gram_rewards_nano: '3000000000' };
  rerender(<ReferralDashboard />);
  expect(screen.getByText('3 friends qualified')).toBeVisible();
});

it('omits the move hint in the Rules tab when the server does not say how many moves qualify', () => {
  mockData = { ...stats, qualifying_min_moves: undefined };
  render(<ReferralDashboard />);
  fireEvent.click(screen.getByRole('tab', { name: 'Rules' }));
  expect(screen.getByRole('heading', { name: 'Earn 1 GRAM per qualified friend' })).toBeVisible();
  expect(screen.queryByText(/individual moves/)).not.toBeInTheDocument();
});

it('keeps qualified activity distinct from credited money and shows available daily bonus charges', () => {
  mockData = {
    ...stats,
    reward_terms: {
      required_games: 3,
      referrer_bonus_cents: 20,
      referrer_xp_bonus: 100,
      recruit_bonus_cents: 5,
      recruit_xp_bonus: 20,
      gram_reward_nano: '1000000000',
      gram_requires_deposit: true,
      daily_bonus_cap: 7,
      daily_bonuses_used: 2,
    },
    milestone_progress: { joined: 3, pending_activity: 1, qualified: 2, usdt_credited: 1, gram_credited: 0 },
  };
  render(<ReferralDashboard />);
  expect(screen.getByText('Earn 0.20 USDT per qualified friend; daily cap: 7 bonuses')).toBeVisible();
  expect(screen.getByText('5/7 ready')).toBeVisible();
  expect(screen.getByRole('progressbar', { name: 'Daily bonus slots' })).toHaveAttribute('aria-valuenow', '2');
  expect(screen.getByRole('progressbar', { name: 'Daily bonus slots' })).toHaveAttribute('aria-valuemax', '7');
  const qualified = screen.getByRole('term', { name: '3 qualifying matches completed' }).parentElement!;
  expect(within(qualified).getByText('2')).toBeVisible();
  const credited = screen.getAllByText('USDT bonuses credited')[0].parentElement!;
  expect(within(credited).getByText('1')).toBeVisible();
  expect(screen.getByText('GRAM rewards are separate from your USDT wager balance')).toBeVisible();
});

it('renders connected milestone quest rail in Card 1 and progressive Friends / Royalties / Rules tabs in Card 2', () => {
  mockData = {
    ...stats,
    activated_referrals: 6,
    milestone_progress: { joined: 12, pending_activity: 6, qualified: 6, usdt_credited: 6, gram_credited: 1 },
    commission_tier: {
      name: 'Knight',
      level: 24,
      active_depth: 3,
      tier_max_depth: 3,
      wager_l1_percent: 1,
      subscription_l1_percent: 12,
      next_tier_name: 'Master',
      next_tier_level: 31,
    },
    milestones: [
      { target: 1, code: 'recruit', xp_reward: 50, usdt_reward_cents: 0, reached: true, credited: true },
      { target: 5, code: 'architect', xp_reward: 200, usdt_reward_cents: 0, reached: true, credited: true },
      { target: 10, code: 'commander', xp_reward: 500, usdt_reward_cents: 100, reached: false, credited: false },
      { target: 25, code: 'elite', xp_reward: 1500, usdt_reward_cents: 0, reached: false, credited: false },
    ],
    recent_referrals: [
      {
        display_name: 'Elena',
        joined_at: '2026-11-01T10:00:00',
        qualifying_games: 2,
        required_games: 3,
        has_deposited: true,
        qualified: false,
        usdt_credited: false,
        gram_credited: false,
      },
    ],
  };

  render(<ReferralDashboard />);

  // Connected milestone quest bar & nodes live directly in Card 1
  const milestoneBar = screen.getByRole('progressbar', { name: 'Milestone progress: 6 of 10 activated friends' });
  expect(milestoneBar).toHaveAttribute('aria-valuenow', '6');
  expect(milestoneBar).toHaveAttribute('aria-valuemax', '10');
  expect(screen.getByText('Next milestone: Network Commander')).toBeVisible();

  // Clicking the 25-friend checkpoint switches the inline preview to Network Elite
  fireEvent.click(screen.getByRole('button', { name: /25/ }));
  expect(screen.getByText('Network Elite')).toBeVisible();

  // Active referrers default to Friends tab showing live per-friend progress
  expect(screen.getByText('Elena')).toBeVisible();
  expect(screen.getByText('2/3 matches')).toBeVisible();
  expect(screen.getByText('Deposited')).toBeVisible();
  expect(screen.getByRole('progressbar', { name: '2/3 matches' })).toHaveAttribute('aria-valuenow', '2');

  // Switching to Royalties tab reveals Commission Tier details
  fireEvent.click(screen.getByRole('tab', { name: 'Royalties' }));
  expect(screen.getByText('Knight commission tier')).toBeVisible();

  // Switching to Rules tab reveals the 3-step qualification checklist
  fireEvent.click(screen.getByRole('tab', { name: 'Rules' }));
  expect(screen.getByRole('heading', { name: 'Earn 1 GRAM per qualified friend' })).toBeVisible();
});

it('shares referral-specific copy without promising a free human game', () => {
  render(<ReferralDashboard />);
  fireEvent.click(screen.getByRole('button', { name: 'Share in Telegram' }));
  const share = jest.requireMock('@/lib/invitations').shareInvitation;
  expect(share).toHaveBeenLastCalledWith(expect.stringContaining('startapp=ref_'), expect.stringContaining('Start with Free Coach'));
  expect(share.mock.calls.at(-1)[1]).not.toMatch(/accept my request|free chess/);
});

it('hides the outer section header when embedded inside a titled drawer or tab', () => {
  render(<ReferralDashboard hideHeader />);
  expect(screen.queryByRole('heading', { name: 'Referral Program' })).not.toBeInTheDocument();
});
