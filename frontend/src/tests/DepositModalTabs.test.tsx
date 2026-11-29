import '@testing-library/jest-dom';
import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import DepositModal from '@/components/Wallet/DepositModal';
import { apiFetch } from '@/lib/api';
import { copyToClipboard } from '@/lib/clipboard';
import { logTelemetryEvent } from '@/lib/telemetry';
import { useTonWallet } from '@tonconnect/ui-react';

jest.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
jest.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
  motion: { div: ({ children }: { children: ReactNode }) => <div>{children}</div> },
}));
jest.mock('@/components/TonConnectProvider', () => ({ __esModule: true, default: ({ children }: { children: ReactNode }) => <>{children}</> }));
jest.mock('@tonconnect/ui-react', () => ({ useTonConnectUI: () => [{ openModal: jest.fn() }], useTonWallet: jest.fn() }));
jest.mock('@ton/core', () => ({ beginCell: jest.fn(), Address: { parse: jest.fn(() => ({})) }, Cell: {} }));
jest.mock('@/components/ui/Drawer', () => ({ Drawer: ({ children }: { children: ReactNode }) => <div role="dialog">{children}</div> }));
jest.mock('@/context/NavbarContext', () => ({ useNavbarHideWhileMounted: jest.fn() }));
let mockLinkedWallet = '';
jest.mock('@/context/UserContext', () => ({ useUser: () => ({ stats: { telegram_id: 123 }, loadingStats: false, syncStats: jest.fn(), walletAddress: mockLinkedWallet }) }));
jest.mock('@/lib/api', () => ({ apiFetch: jest.fn().mockResolvedValue({ ok: false, json: async () => ({}) }) }));
jest.mock('@/lib/telegram', () => ({ telegramHaptic: jest.fn() }));
jest.mock('@/lib/clipboard', () => ({ copyToClipboard: jest.fn().mockResolvedValue(true) }));
jest.mock('@/lib/telemetry', () => ({ logTelemetryEvent: jest.fn() }));

const tabLabels = () => screen.getAllByText(/^tab_/).map(el => el.textContent);

beforeEach(() => { mockLinkedWallet = ''; (useTonWallet as jest.Mock).mockReturnValue(null); });
afterEach(() => jest.clearAllMocks());

it('opens on manual USDT transfer for a player with no wallet', () => {
  render(<DepositModal onClose={jest.fn()} onSuccess={jest.fn()} />);
  expect(tabLabels()).toEqual(['tab_direct', 'tab_crypto']);
  expect(screen.queryByText('tab_card')).not.toBeInTheDocument();
  expect(screen.queryByText('connected_deposit')).not.toBeInTheDocument();
  expect(logTelemetryEvent).toHaveBeenCalledWith('deposit_modal_open', expect.objectContaining({ default_tab: 'direct', has_wallet: false }));
  expect(screen.queryByText('UQD_n02bdxQxFztKTXpWBaFDxo713qIuETyefIeK7wiUB0DN')).not.toBeInTheDocument();
});

it('keeps the connected-wallet tab first after authenticated deposit config loads', async () => {
  (apiFetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: async () => ({
    master_wallet_address: 'UQ-production-wallet', telegram_id: 123, deposit_memo: 'ref_123',
  }) });
  render(<DepositModal onClose={jest.fn()} onSuccess={jest.fn()} walletAddress="UQ-linked-wallet" />);
  expect(tabLabels()).toEqual(['tab_crypto', 'tab_direct']);
  await waitFor(() => expect(screen.getByText('connected_deposit')).toBeInTheDocument());
  expect(logTelemetryEvent).toHaveBeenCalledWith('deposit_modal_open', expect.objectContaining({ default_tab: 'crypto', has_wallet: true }));
});

it('uses the account wallet when the opening screen does not pass one', () => {
  mockLinkedWallet = 'UQ-account-wallet';
  render(<DepositModal onClose={jest.fn()} onSuccess={jest.fn()} />);
  expect(tabLabels()).toEqual(['tab_crypto', 'tab_direct']);
  expect(logTelemetryEvent).toHaveBeenCalledWith('deposit_modal_open', expect.objectContaining({ default_tab: 'crypto', has_wallet: true }));
});

it('keeps the connected-wallet tab first when TonConnect already holds a session', () => {
  (useTonWallet as jest.Mock).mockReturnValue({ account: { address: '0:abc' } });
  render(<DepositModal onClose={jest.fn()} onSuccess={jest.fn()} />);
  expect(tabLabels()).toEqual(['tab_crypto', 'tab_direct']);
});

it('logs a tab switch with where the player came from', () => {
  render(<DepositModal onClose={jest.fn()} onSuccess={jest.fn()} />);
  fireEvent.click(screen.getByText('tab_crypto'));
  expect(logTelemetryEvent).toHaveBeenCalledWith('deposit_tab_selected', { tab: 'crypto', from: 'direct' });
});

it('updates amount, net credit summary, and connected CTA via quick-amount presets', async () => {
  (useTonWallet as jest.Mock).mockReturnValue({ account: { address: 'UQ-connected-wallet-1234' } });
  (apiFetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: async () => ({
    master_wallet_address: 'UQ-production-wallet', telegram_id: 123, deposit_memo: 'ref_123',
  }) });
  render(<DepositModal onClose={jest.fn()} onSuccess={jest.fn()} />);

  await waitFor(() => expect(screen.getByText('connected_deposit')).toBeInTheDocument());
  expect(screen.getByRole('button', { name: 'connected_deposit_cta · $10.00' })).toBeInTheDocument();
  expect(screen.getByText('+$9.50 USDT')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '$25' }));
  expect(screen.getByRole('button', { name: 'connected_deposit_cta · $25.00' })).toBeInTheDocument();
  expect(screen.getByText('-$1.25')).toBeInTheDocument();
  expect(screen.getByText('+$23.75 USDT')).toBeInTheDocument();
});

it('surfaces shortfall preset and guided manual transfer copy actions', async () => {
  (apiFetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: async () => ({
    master_wallet_address: 'UQ-production-wallet', telegram_id: 123, deposit_memo: 'ref_123',
  }) });
  render(<DepositModal onClose={jest.fn()} onSuccess={jest.fn()} chosenWager={500} walletBalance={120} />);

  // Shortfall is $3.80 -> gross needed after 5% fee is $4.00
  expect(screen.getByRole('button', { name: '$4.00' })).toHaveAttribute('aria-pressed', 'true');
  await waitFor(() => expect(screen.getByText('UQ-production-wallet')).toBeInTheDocument());
  expect(screen.getByText('4.00 USDT')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'copy_memo' }));
  await waitFor(() => expect(copyToClipboard).toHaveBeenCalledWith('ref_123'));
  expect(logTelemetryEvent).toHaveBeenCalledWith('deposit_address_copied', { field: 'memo', method: 'manual_transfer' });
});
