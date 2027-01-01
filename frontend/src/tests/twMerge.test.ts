import { twMerge } from '@/lib/twMerge';

describe('twMerge with design-system tokens', () => {
  it('keeps a token font size and a token colour together', () => {
    expect(twMerge('text-brand-muted', 'text-caption')).toBe('text-brand-muted text-caption');
    expect(twMerge('text-caption', 'text-brand-primary')).toBe('text-caption text-brand-primary');
  });

  it('lets a token font size replace a default one', () => {
    expect(twMerge('text-sm', 'text-caption')).toBe('text-caption');
    expect(twMerge('text-caption', 'text-lg')).toBe('text-lg');
  });

  it('lets a semantic radius replace the base radius', () => {
    expect(twMerge('rounded-2xl', 'rounded-card')).toBe('rounded-card');
    expect(twMerge('rounded-card', 'rounded-hero')).toBe('rounded-hero');
  });

  it('lets a token shadow replace a default shadow', () => {
    expect(twMerge('shadow-sm', 'shadow-premium')).toBe('shadow-premium');
  });
});
