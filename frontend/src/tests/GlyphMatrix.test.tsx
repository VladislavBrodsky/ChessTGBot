import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { GlyphMatrix } from '@/components/ui/GlyphMatrix';

jest.mock('@/hooks/useAnimationsEnabled', () => ({
  useAnimationsEnabled: jest.fn(() => false),
}));

it('renders a decorative pointer-events-none canvas safe under jsdom and reduced motion', () => {
  const { container } = render(<GlyphMatrix opacity={0.12} cellSize={20} />);
  const canvas = container.querySelector('canvas');
  expect(canvas).toBeInTheDocument();
  expect(canvas).toHaveAttribute('aria-hidden', 'true');
  expect(canvas).toHaveClass('pointer-events-none');
});
