import { expect, test, type Page } from '@playwright/test';
import { availableQuest } from './fixtures';

const mockUser = {
  telegram_id: 999_001,
  first_name: 'E2E',
  last_name: 'Player',
  username: 'e2e_player',
  elo: 1200,
  games_played: 4,
  wins: 3,
  losses: 1,
  draws: 0,
  xp: 250,
  level: 2,
  region: 'americas',
};

async function enableLocalTestIdentity(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem('telegram_web_auth', 'id=999001&hash=e2e-invalid-signature');
  });
}

async function prepareAuthenticatedPage(page: Page, requests?: Map<string, number>) {
  await enableLocalTestIdentity(page);
  await page.addInitScript(() => localStorage.setItem('onboarding_completed', 'true'));
  await mockApi(page, requests);
}

async function mockApi(page: Page, requests?: Map<string, number>) {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    requests?.set(path, (requests.get(path) || 0) + 1);

    const response = path.endsWith('/gamification/engagement/status')
      ? availableQuest
      : path.endsWith('/wallet/balance')
      ? {
          balance: 1250,
          wallet_address: 'EQE2EWalletAddress',
          telegram_id: mockUser.telegram_id,
          master_wallet_address: 'UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ',
          deposit_memo: `ref_${mockUser.telegram_id}`,
        }
      : path.endsWith('/wallet/transactions')
        ? []
        : path.endsWith('/users/sync')
          ? mockUser
          : path.endsWith('/game/active')
            ? { active_game_id: null }
            : path.endsWith('/game/create')
              ? { game_id: 'e2e-ai-game' }
            : {};

    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(response) });
  });
}

test.describe('browser safety net', () => {
  test.beforeEach(async ({ page }) => {
    // The real SDK is an external dependency and can synthesize a WebApp
    // object in a normal browser. E2E auth must be controlled solely by the
    // explicit, local-only identity above.
    await page.route('https://telegram.org/js/telegram-web-app.js', (route) => route.abort());
  });

  test('redirects an unauthenticated protected route to login', async ({ page }) => {
    await page.goto('/en/home', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/en\/login$/, { timeout: 20_000 });
  });

  test('keeps referral QR links public and rejects invalid codes', async ({ page }) => {
    test.setTimeout(90_000);
    await page.route('https://api.qrserver.com/**', route => route.abort());
    await page.goto('/en/qr?code=friend_123', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'You are invited to play' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open invitation in Telegram' })).toHaveAttribute('href', /startapp=ref_friend_123$/);
    await page.goto('/en/qr?code=bad%3Fstart%3Devil', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('p[role="alert"]')).toContainText('invalid', { timeout: 20_000 });
    await expect(page.getByRole('link', { name: 'Open invitation in Telegram' })).toHaveCount(0);
  });

  test('renders the desktop login fallback without horizontal overflow', async ({ page }) => {
    await page.goto('/en/login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test('keeps Arabic markup RTL and within the viewport', async ({ page }) => {
    await page.goto('/ar/login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test('loads wallet data once without a balance polling loop', async ({ page }) => {
    const requests = new Map<string, number>();
    await enableLocalTestIdentity(page);
    await mockApi(page, requests);

    await page.goto('/en/wallet', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Wallet|Deposit/, { timeout: 10_000 });
    await page.waitForTimeout(1_000);
    // React Strict Mode intentionally mounts effects twice in `next dev`.
    // A higher number would regress into the old unbounded request loop.
    expect(requests.get('/api/v1/wallet/balance') || 0).toBeLessThanOrEqual(1);
    expect(requests.get('/api/v1/wallet/transactions') || 0).toBeLessThanOrEqual(2);
  });

  test('shows the dashboard with the authenticated local test identity', async ({ page }) => {
    const requests = new Map<string, number>();
    await prepareAuthenticatedPage(page, requests);

    await page.goto('/en/home', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/en\/home$/);
    await expect.poll(() => requests.get('/api/v1/users/sync') || 0, { timeout: 20_000 }).toBeGreaterThanOrEqual(1);
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });
  });

  test('completes the first-run onboarding queue and persists completion', async ({ page }) => {
    await enableLocalTestIdentity(page);
    await page.addInitScript(() => localStorage.removeItem('onboarding_completed'));
    await mockApi(page);

    await page.goto('/en/home', { waitUntil: 'domcontentloaded' });
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    for (let slide = 0; slide < 3; slide += 1) {
      await dialog.getByRole('button', { name: 'Next' }).click();
    }
    await dialog.getByRole('button', { name: 'Get Started' }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('onboarding_completed'))).toBe('true');
  });

  test('opens Free Coach and lets a player select a difficulty', async ({ page }) => {
    await prepareAuthenticatedPage(page);

    await page.goto('/en/game', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Play Free Coach/i }).click();
    await expect(page.getByRole('dialog', { name: 'Choose Free Coach difficulty' })).toBeVisible();
    await expect(page.getByText('Choose a Free Coach level')).toBeVisible();
    await page.getByRole('button', { name: 'Easy 800 Elo' }).click();
    await expect(page.getByRole('button', { name: 'Start practice game' })).toBeVisible();
  });

  test('starts a Free Coach game and opens its active-game route', async ({ page }) => {
    const requests = new Map<string, number>();
    await prepareAuthenticatedPage(page, requests);

    await page.goto('/en/game', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Play Free Coach/i }).click();
    await page.getByRole('button', { name: 'Easy 800 Elo' }).click();
    await page.getByRole('button', { name: 'Start practice game' }).click();
    await expect(page).toHaveURL(/\/en\/game\?id=e2e-ai-game$/);
    expect(requests.get('/api/v1/game/create')).toBe(1);
  });

  test('keeps deposit and withdrawal validation local until a valid request', async ({ page }) => {
    test.setTimeout(90_000);
    const requests = new Map<string, number>();
    await prepareAuthenticatedPage(page, requests);

    await page.goto('/en/wallet', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Deposit/i }).click();
    const depositDialog = page.getByRole('dialog', { name: 'Deposit USDT', exact: true });
    const methods = depositDialog.getByRole('tablist');
    await expect(methods.getByRole('tab', { name: 'Crypto Wallet' })).toHaveAttribute('aria-selected', 'true');
    await expect(methods.getByRole('tab', { name: 'Direct Transfer' })).toBeVisible();
    await expect(methods.getByRole('tab', { name: /Card/i })).toHaveCount(0);
    await expect(depositDialog.getByRole('button', { name: /Reconnect Wallet App|Connect Wallet to (?:Top Up|Deposit)/i })).toBeVisible();
    await depositDialog.getByRole('button', { name: 'Close dialog' }).click();
    await expect(depositDialog).toBeHidden({ timeout: 10_000 });
    await page.getByRole('button', { name: /Withdraw/i }).click();
    const withdrawDialog = page.getByRole('dialog', { name: 'Withdraw USDT', exact: true });
    const amount = withdrawDialog.getByRole('spinbutton');
    await amount.fill('100');
    await expect(amount).toHaveAttribute('aria-invalid', 'true');
    await expect(withdrawDialog.getByRole('button', { name: /Insufficient Platform Balance/i })).toBeDisabled();
    expect(requests.get('/api/v1/wallet/withdraw') || 0).toBe(0);
  });

  test('renders the authenticated Arabic dashboard in RTL', async ({ page }) => {
    await prepareAuthenticatedPage(page);

    await page.goto('/ar/home', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/ar\/home$/);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });
  });
});
