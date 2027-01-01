import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge only knows Tailwind's default scales. Our `@theme` (styles/theme.css) and `@utility` (styles/tokens.css)
 * tokens are unknown to it, which caused two silent conflicts in Button and Card:
 *   - `text-caption` was read as a COLOUR, so it deleted a sibling `text-brand-muted` (and vice versa).
 *   - `rounded-card` / `rounded-hero` never replaced the base `rounded-2xl`; CSS source order decided the radius.
 * Registering the tokens here makes the last class win, as authors expect.
 */
export const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['caption', 'nav-label', 'page-title', 'section-title'] }],
      rounded: [{ rounded: ['chip', 'control', 'tile', 'row', 'card', 'hero', 'sheet', 'pill'] }],
      shadow: [{ shadow: ['premium', 'neon', 'inner-glow'] }],
    },
  },
});
