import { apiFetch } from '@/lib/api';
import { flushTelemetry, logTelemetryEvent } from '@/lib/telemetry';

jest.mock('@/lib/api', () => ({ apiFetch: jest.fn() }));

const mockedFetch = apiFetch as jest.Mock;

it('sends a deposit event immediately and retries a rejected batch', async () => {
  jest.useFakeTimers();
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  mockedFetch
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce({ ok: true, status: 200 });

  logTelemetryEvent('deposit_modal_open', { source: 'wallet' });
  await flushTelemetry();

  expect(mockedFetch).toHaveBeenCalledTimes(1);
  const firstRequest = mockedFetch.mock.calls[0][1];
  expect(firstRequest.keepalive).toBe(true);
  expect(JSON.parse(firstRequest.body)).toEqual({
    events: [{ event_type: 'deposit_modal_open', event_data: { source: 'wallet' } }],
  });

  await jest.advanceTimersByTimeAsync(10_000);
  await flushTelemetry();

  expect(mockedFetch).toHaveBeenCalledTimes(2);
  expect(mockedFetch.mock.calls[1][1].body).toBe(firstRequest.body);
  errorSpy.mockRestore();
  jest.useRealTimers();
});
