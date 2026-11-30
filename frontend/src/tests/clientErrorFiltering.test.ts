import { isIgnoredClientError } from '@/lib/logger';

describe('isIgnoredClientError', () => {
  it('filters benign ResizeObserver loop notifications and anonymous script errors', () => {
    expect(isIgnoredClientError('ResizeObserver loop limit exceeded')).toBe(true);
    expect(isIgnoredClientError('ResizeObserver loop completed with undelivered notifications.')).toBe(true);
    expect(isIgnoredClientError('Script error.')).toBe(true);
  });

  it('preserves actionable application errors', () => {
    expect(isIgnoredClientError('Cannot read properties of undefined (reading "fen")')).toBe(false);
    expect(isIgnoredClientError('Error invoking postEvent: Java object is gone')).toBe(false);
  });
});
