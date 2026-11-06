# AbbaYouth UI Foundation

Shared React UI primitives for the warm premium community experience. The system keeps the approved plum, burgundy, lavender, and warm-white identity. The supplied logo remains an unmodified image asset; World artwork and canvas behavior are outside this system.

## Tokens

`src/styles/tokens.css` is the source for semantic colors, 4px spacing steps, radii, elevation, typography, motion duration/easing, z-index, and responsive reference breakpoints. Feature CSS should use semantic tokens (`--ui-*`) instead of introducing competing palettes. DM Sans remains the body face; the existing editorial face is used sparingly for display headings.

Contrast pairs (WCAG relative luminance; text / background):

| Foreground | Background | Ratio |
|---|---|---:|
| `#F4EEF7` | `#100A18` | 17.08:1 |
| `#F4EEF7` | `#171020` | 16.28:1 |
| `#F4EEF7` | `#21172B` | 15.07:1 |
| `#F4EEF7` | `#572039` | 11.02:1 |
| `#C7A2D5` | `#100A18` | 8.86:1 |
| `#C7A2D5` | `#21172B` | 7.82:1 |
| `#AAA0B5` | `#100A18` | 7.79:1 |
| `#AAA0B5` | `#21172B` | 6.88:1 |

## Components

Import from `src/components/ui`. Use Button for actions, IconButton only with a meaningful accessible label, Field to connect control labels/hints/errors, and Card for grouped content (interactive Card renders as a keyboard-operable button or link). Badge communicates status; Chip is a filter/selection affordance. Avatar uses initials when no image is available. Dialog and Sheet provide modal focus containment, Escape close, scroll lock, and focus restoration. Feedback/Toast use live regions; Skeleton is decorative while loading; EmptyState describes a genuinely empty collection. Tabs supports arrow/Home/End keys; SegmentedControl is a small mutually exclusive choice. Spinner exposes a status label.

## Accessibility and motion

Controls have visible `:focus-visible` treatment and minimum 44px action targets (compact Button is an exception for dense existing layouts and should be avoided on touch). Labels must be visible; do not rely on placeholders. Errors are textual and announced; status is never color-only. Dialogs have a title, focus trap, Escape handling, body scroll lock, and focus restoration. `MotionConfig reducedMotion="user"` is installed at the app root. Shared motion presets live in `src/lib/motion.js`; prefer opacity/transform, and preserve reduced-motion preferences. Avoid animating the World canvas.

## Responsive usage

Design mobile-first. Let fields and primary actions fill their column on narrow screens, keep long labels readable, and permit intentional wrapping rather than horizontal overflow. Reference checks: 390×844, 768×1024, 1440×900.

The `/design` route exists only in Vite development mode and is a visual/keyboard state showcase, not a production feature.
