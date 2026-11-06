# AbbaYouth Community App — Design Direction & Implementation Blueprint

**Status:** Phase 2 design specification; no application implementation is included.  
**Source of truth:** current repository source as inspected for this document. The Phase 1 audit is supporting context.  
**Audience:** future product design and engineering implementation work.

---

## 1. Executive Design Direction

Evolve the existing AbbaYouth app into a warm, premium community experience centered on spiritual reflection and real relationships. Retain the burgundy, plum, violet, and soft-white identity; add restrained warm coral and nature colors as accents. Use DM Sans for practical interface reading and Playfair Display only for selected editorial moments. Preserve the hand-drawn 2D world, its fixed map concept, player movement, collision logic, location data, prayer candles, and Supabase Realtime presence.

The current application is a React 19/Vite shell with Supabase Auth gating and component-state navigation. `Dashboard.jsx` selects among Check-in, Prayer Wall, History, Streak, Komsel, Profile, and World. Feature components query Supabase directly. `WorldMap.jsx` is a custom Canvas 2D scene and `worldData.js` resolves Komsel records to locations. The blueprint therefore favors incremental UI and interaction changes around existing components and data flows. It does not require a new router, state library, or world renderer.

The largest foundation task is to consolidate the older blue/purple globals in `index.css` with the newer community tokens in `design-system.css`. Then introduce shared accessible component patterns and progressively apply them to each page. Keep feature behavior and Supabase contracts stable while changing presentation and user feedback.

### Evidence labels

- **Verified:** directly visible in current source.
- **Recommendation:** proposed design or implementation direction.
- **Needs runtime verification:** source indicates a concern, but actual browser/device behavior was not tested.

---

## 2. Approved Design Principles

1. **Community first.** Make group belonging, prayer, shared growth, and member identity easy to recognize.
2. **Premium but approachable.** Use strong hierarchy, considered spacing, clear typography, and restrained material effects without making the experience feel formal or distant.
3. **Playful without becoming childish.** Keep mascots, expressive mood choices, milestones, and illustrated world details purposeful and age-appropriate.
4. **Immersive without sacrificing usability.** Treat World as a distinctive place while retaining clear controls, navigation back to the app, and accessible equivalents.
5. **Consistent across every page.** Use one semantic token system and shared components; allow feature-specific illustration and accent colors.
6. **Accessible by default.** Use native semantics, keyboard access, visible focus, programmatic labels, status announcements, contrast-safe colors, and reduced-motion support.
7. **Mobile-first responsive behavior.** Every feature must remain reachable and usable on a phone, including World and History.
8. **Functional before decorative.** Prioritize clear task completion, data feedback, and readable content. Decoration must never hide or compete with controls.
9. **Reuse components instead of duplicating implementations.** Centralize buttons, inputs, cards, status states, and feedback patterns.
10. **Preserve the existing application architecture wherever practical.** Keep Supabase, authentication, current workflows, the custom world, its coordinate/data model, and Realtime presence unless a concrete, documented defect justifies a targeted change.

Avoid unrelated generic dashboard patterns, excessive glass effects, broad gradient use, floating control clutter, all-purpose rounded cards, low-contrast text, decorative motion without meaning, and mockups in place of working features.

---

## 3. Proposed Color System

The following values are implementation-ready starting tokens, subject to contrast measurement against their actual adjacent surfaces. The proposed coral is an accent and should **not** be used for small text on light surfaces or with white text for controls; use deep plum text/icons on coral fills. Avoid using translucent border values as text colors.

### Brand and surfaces

| Token | Proposed value | Intended use |
|---|---|---|
| `color-brand-plum` | `#100A18` | Main app background; deep text on light accent surfaces. |
| `color-brand-burgundy` | `#572039` | AbbaYouth identity, selected emphasis, meaningful achievement accents. |
| `color-brand-violet` | `#8066A5` | Primary interactive accent and links; verify white text at actual size/weight before use. |
| `color-brand-violet-strong` | `#6E548F` | Safer filled-button variant where white label contrast is required; verify against the final label size. |
| `color-accent-coral` | `#F2B59D` | Warm highlights, mood illustration accents, decorative strokes, badges with deep-plum foreground. |
| `color-text-primary` | `#F4EEF7` | Primary text on dark backgrounds. |
| `color-text-secondary` | `#AAA0B5` | Supporting text on dark surfaces; retain sufficient size/contrast. |
| `color-bg` | `#100A18` | App canvas. |
| `color-bg-raised` | `#171020` | Distinct page/section background where needed. |
| `color-surface` | `#21172B` | Cards, form controls, navigation surfaces. |
| `color-surface-raised` | `#2A1E35` | Focused, selected, or nested surface. |
| `color-border` | `rgba(220,195,235,.14)` | Standard separators and card outlines. |
| `color-border-strong` | `rgba(220,195,235,.26)` | Active/focus boundaries; do not rely on color alone for state. |

### Semantic states

| Token | Proposed value | Use |
|---|---|---|
| `color-success` | `#9BD4A6` | Success icon/label and positive state; pair with a sufficiently dark surface. |
| `color-warning` | `#F2C879` | Caution, grace-period or pending state; not a decorative general accent. |
| `color-error` | `#F08D9A` | Validation, upload, network, and action failure. |
| `color-info` | `#AFC5E8` | Neutral informative state. |

Use text/icon and shape as well as color to communicate status. Status tokens should be contrast-tested on both the default and raised surfaces before implementation.

### World environment colors

Keep world colors distinct enough to give the map a readable natural palette while retaining shared brand landmarks:

- Night/plum world background: `#100A18`.
- Dark forest and garden foliage: muted green family around `#31513D` and `#B6D8B1` for highlights.
- Warm path/lamplight: muted gold around `#D7B879`.
- Main hub accent: soft violet `#C7A2D5` with burgundy/plum structure.
- Komsel accents: per-location accent from existing `world_accent`, with a restrained fallback palette; never encode group identity by hue alone.
- Water and dusk lighting: low-saturation blue/teal with readable edge contrast.

World-specific colors are illustrative, not a second application UI palette. Keep text panels and controls on the shared surface/text tokens.

### Contrast and interaction requirements

- Verify WCAG AA contrast for normal text and meaningful control boundaries after final backgrounds are selected.
- Avoid white text on `#F2B59D`; use `#100A18` or another tested dark foreground.
- Coral on plum can be used for larger decorative emphasis, but measure small text before shipping.
- Use a non-color cue for selected, error, success, and current navigation states.
- Focus indicators must remain visible against both plum and elevated surfaces.

---

## 4. Typography System

### Families

- **Interface/body:** DM Sans, with system sans-serif fallbacks.
- **Editorial accent:** Playfair Display, used selectively for key spiritual reflection titles or a short page heading. Do not use it for dense data, controls, navigation, or long body copy.
- Avoid introducing further display fonts. Keep Indonesian copy readable and natural.

### Hierarchy

| Style | Desktop target | Mobile target | Use |
|---|---:|---:|---|
| Display/editorial | 40–56 px, 1.08–1.18 line height | 32–40 px | One key page/feature moment; short text only. |
| H1 | 32–40 px, 1.15 | 28–34 px | Page title. |
| H2 | 24–30 px, 1.2 | 22–26 px | Major section or card title. |
| H3 | 18–22 px, 1.3 | 18–20 px | Card or sub-section title. |
| Body large | 16–18 px, 1.55–1.7 | 16–18 px | Introductory or reflective copy. |
| Body | 14–16 px, 1.5–1.7 | 14–16 px | Main content and form values. |
| Label | 13–14 px, 1.4, medium/semibold | 13–14 px | Form labels, tabs, compact actions. |
| Caption | 12–13 px, 1.4–1.5 | 12–13 px | Metadata; do not use for essential instructions. |
| Micro-label | 11–12 px, medium/semibold | 11–12 px | Short uppercase overline or secondary metadata only. |

Use fluid `clamp()` for page headings where useful, but set sensible minimums. Avoid tracking-heavy all-caps paragraph labels. Preserve comfortable line length (roughly 60–75 characters for long prose).

---

## 5. Spacing, Layout, Shape, and Elevation

### Spacing scale

Use a 4 px base rhythm: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80`. Component internals should usually use 8/12/16/24. Reserve 40–80 for section separation and larger editorial layouts. Do not force every existing pixel value into the scale if doing so would damage the world canvas or existing interaction geometry.

### Page layout

- Main dashboard content: readable maximum width around 1120–1200 px; narrow reading/form pages around 680–760 px.
- Desktop page padding: 32–48 px horizontal depending on width; tablet: 24 px; mobile: 16–20 px plus safe-area insets where fixed controls are present.
- Section separation: 32–48 px desktop, 24–32 px mobile.
- Align page titles, section content, and cards to a consistent content edge.
- Reserve space beneath fixed mobile navigation; ensure the last form action/card can scroll above it.
- Avoid stacking multiple translucent/floating elements over dense page content.

### Shape and borders

Use a restrained radius scale: `6 px` for compact controls, `10 px` for inputs/small surfaces, `14 px` for common cards, `20 px` for feature panels, and `28 px` only for hero/large modal surfaces. Not every content group needs a card. Prefer spacing and section dividers for grouping where possible.

Borders should be subtle at rest and clearer on focus/selection. Elevation should come from one soft, low-opacity shadow layer, not multiple glows. Reserve blur/glass for navigation overlays or map controls where content genuinely passes behind.

### Motion

- Default interaction transitions: 140–220 ms; page transitions: 180–280 ms; loading feedback should communicate progress without demanding attention.
- Use small press/hover changes, opacity, border, and limited translation. Avoid persistent ambient motion on every screen.
- Preserve meaningful mascot mood response, check-in result entrance, and world animation where they add feedback.
- Respect `prefers-reduced-motion` in CSS and in JavaScript/canvas loops. Provide static scene/character states when reduced motion is requested.
- Pause or slow nonessential continuous canvas animation while hidden or offscreen; avoid changing player/network semantics as part of this optimization.

---

## 6. Component Design Standards

All components need visible keyboard focus, disabled/loading states, clear labels, adequate target size, and responsive content. Use native HTML before adding ARIA. Never make a clickable `div` the only way to perform an action.

| Component | Purpose and appearance | Variants/states | Responsive behavior | Accessibility requirements |
|---|---|---|---|---|
| **Buttons** | Clear actions; restrained filled, outlined, ghost, and text styles. Primary uses tested plum/violet fill and high-contrast label; coral fill uses deep-plum label. | Primary, secondary, subtle, destructive; default, hover, focus-visible, pressed, disabled, loading. | Full-width only for narrow/high-priority forms where useful; labels may wrap rather than clip. | Native `<button>`; explicit type; accessible name; visible focus; disabled state; spinner must not replace name. Minimum practical target about 44×44 px on touch. |
| **Inputs** | Surface contrast, visible label, concise hint/error text; no placeholder-only labeling. | Text, email, password, disabled/read-only, invalid, loading if applicable. | Full width; prevent viewport zoom on iOS by keeping text at least 16 px. | `<label for>`; correct input type/autocomplete; `aria-describedby` for hint/error; `aria-invalid` only when invalid. |
| **Textareas** | For prayer and reflection notes; show optional/character-limit guidance near field. | Default, focused, invalid, disabled, read-only. | Full width and vertically resizable within layout limits. | Label and help text association; character count announced only when useful, avoid noisy live updates. |
| **Selects** | Native/select-like Komsel choice with clear selected value and arrow affordance. | Default, focused, invalid, disabled, loading/empty list. | Full width on mobile. | Native `<select>` preferred; associated label; provide loading/empty/error message for options. |
| **Cards** | Group related information; mostly flat surfaces with border and one elevation level. | Content, selected, interactive, stat, member, reflection. | Single column on phones; internal content wraps; avoid fixed widths. | Noninteractive cards remain non-focusable; interactive cards use link/button semantics. |
| **Desktop navigation** | Main app areas in a clear header, current section visibly and semantically selected. | Current, hover, focus. | Collapse/reflow at tablet widths without squeezing labels. | `<nav aria-label>`; current item uses `aria-current`; logical tab order and focus. |
| **Bottom navigation** | Persistent, compact route between core member sections. | Current and inactive. | Safe-area-aware, never cover content; include all destinations or a visible, accessible “More” route for secondary destinations. World and History must remain reachable. | Native buttons/links; current state; text labels cannot be icon-only; focus order; ensure fixed bar does not trap or obscure focus. |
| **Dialogs** | Focused member detail or confirmation; dark surface with clear heading and close action. | Modal, nonmodal where suitable; loading/error content. | Near-full-screen sheet on small phones, with scrollable body and persistent close affordance. | Prefer tested dialog primitive or native dialog; label via heading; focus enters, remains contained when modal, Escape closes where safe, focus returns to opener; announce errors. |
| **Dropdowns** | Small contextual choices only; avoid hiding primary navigation in an undiscoverable menu. | Open/closed, selected, disabled. | Fit viewport and touch. | Keyboard arrows/Escape and focus behavior if custom; use native controls where possible. |
| **Toast/status** | Brief confirmation for noncritical actions; inline alert for errors that need action. | Info, success, warning, error; entering/exiting. | Wrap text and stay above bottom navigation/safe area. | `role=status`/polite live region for routine success; `role=alert` for urgent actionable errors; do not rely on color/icon alone; dismiss affordance for persistent messages. |
| **Tabs** | Switch Komsel subviews without page navigation. | Selected/unselected, focus, disabled if needed. | Horizontal scroll or compact wrapping on phones without clipping. | `tablist`, `tab`, `tabpanel` only when implementing keyboard tab behavior; arrows and Home/End; `aria-selected`, `aria-controls`. Otherwise use buttons that change a section with a simpler semantic model. |
| **Badges** | Compact status, streak, group, or milestone cue. | Neutral, success, warning, selected. | Allow label wrap or a compact form; do not crowd nav. | Text/icon label makes meaning clear; do not encode state through color alone. |
| **Avatar** | Member identity; image or initials fallback. | Small, standard, large; online/selected decoration separate from avatar. | Scale down without cropping faces; preserve dimensions while loading. | Meaningful alt text when identity is informative; empty alt when adjacent name duplicates it; upload trigger is a labelled button/input. |
| **Profile cards** | Member summaries in Komsel; name and available profile details. | Default, selected, loading, no-photo. | Single-column or two-column grid based on available width; no hover-only details. | Entire card action must be keyboard usable; visible focus; explicit open/details name. |
| **Skeletons** | Indicate known content shape during loading. | Text, card, avatar/list. | Match responsive layout. | Mark decorative skeletons `aria-hidden`; expose a nearby loading status. Avoid indefinitely shimmering content. |
| **Empty states** | Explain that there is no content and give a relevant next step if one exists. | No check-ins, no requests, no group photos, no members. | Compact, readable, avoid huge blank panels on mobile. | Plain text explains state; action has a clear name; illustration decorative unless it conveys unique information. |
| **Error states** | Explain failure and support recovery. | Inline field, section query, save/upload, world connection. | Fit width and remain near the affected content. | Plain-language message, status semantics, retry/action keyboard accessible; preserve user-entered content when safe. |

---

## 7. Page-by-Page Design Direction

### Authentication: Login and Registration

- **Verified current UX:** `Auth.jsx` contains login/register mode tabs, Komsel selection for registration, email/password input, password visibility toggle, inline message, mascot, animated background, and a breakpoint decision based on `window.innerWidth` during render.
- **Main goal:** enter or create an account with confidence and understand the next step.
- **Layout:** centered, narrow form on mobile; on desktop, a balanced mascot/story panel beside the form. Keep decoration behind the content, not as a competing layer.
- **Hierarchy:** AbbaYouth welcome and one short supporting sentence → mode switch → labelled fields → validation/status → primary action.
- **Interactions:** native form submit should support Enter; password reveal is a named toggle; preserve registration’s Komsel selection and metadata behavior.
- **Responsive:** use CSS breakpoints rather than render-time window width; hide or reposition mascot without delaying or hiding the form.
- **Accessibility:** explicit labels, autocomplete, error association, live registration result, keyboard mode switch, contrast and focus.
- **Preserve:** Supabase Auth sign-in and sign-up, email/password flow, name/Komsel metadata, verification message, mascot identity.
- **Technical risks:** current form is not a semantic form in inspected source; validate actual email/password requirements and avoid changing auth rules without separate approval.

### Complete Profile

- **Verified current UX:** `CompleteProfile.jsx` loads Komsel choices and asks for name and Komsel; it inserts a profile and continues after success/duplicate record.
- **Main goal:** finish the minimum profile needed to enter the member app and appear in the world.
- **Layout:** concise step panel with clear reason for requested information, fields, and one primary save action.
- **Hierarchy:** “Complete your profile” → why it matters → name and Komsel → inline save status.
- **Interactions:** disable duplicate submit while saving; preserve data on errors; provide loading/empty/error state for Komsel list.
- **Responsive/accessibility:** full-width fields, explicit labels, select status, announcement for errors and save outcome.
- **Preserve:** profile insert, existing duplicate handling, selected Komsel semantics, callback to gated app.
- **Technical risks:** option-fetch failure currently has no visible state; ensure error messaging does not expose unnecessary backend detail.

### Dashboard and Check-in

- **Verified current UX:** Dashboard owns section state and shared shell; CheckIn has mood choices, note, generated verse/reflection/question, mascot mood, daily lookup, and streak update. Dashboard has a second legacy check-in flow alongside the active `CheckIn` component.
- **Main goal:** give a member a calm, personal daily moment and clear route to community features.
- **Layout:** retain a focused check-in composition: welcome/date and character in a supporting column; mood and note in the main task area; result as a readable reflection panel. Reduce competing ambient decoration.
- **Hierarchy:** greeting/date → “how are you feeling?” → mood selection → optional note → action → reflection result and streak feedback.
- **Interactions:** selected mood is clear; show generating state; prevent duplicate submit; preserve note on failure; announce result/status without moving focus unexpectedly.
- **Responsive:** stacked layout on phones; keep mood options large and thumb-friendly; bottom nav clearance; do not force a two-column grid at narrow widths.
- **Accessibility:** retain `aria-pressed` mood semantics; label textarea; make loading/result updates accessible; reduced-motion mascot and background behavior.
- **Preserve:** six mood values, Edge Function invocation, check-in record fields, daily gate, grace-period streak calculation, current result content.
- **Technical risks:** source awaits insert/update but does not consistently inspect Supabase error results; do not alter streak business rules during visual redesign. Confirm whether legacy duplicate logic has any external dependency before cleanup.

### Prayer Wall

- **Verified current UX:** active prayer requests list, post composer, anonymous option, and support toggle with count.
- **Main goal:** share a request and respond to others with prayer.
- **Layout:** top editorial introduction, concise composer, clear privacy choice, then feed ordered by recency. Each request should prioritize request text, name/anonymity, date, and prayer action/count.
- **Interactions:** native anonymity checkbox; pending submit state; preserve draft on failure; optimistic support changes only if rollback is handled, otherwise show confirmed update after successful persistence.
- **Responsive:** single-column feed; buttons remain usable at thumb size; metadata wraps cleanly.
- **Accessibility:** semantic checkbox/button, action names describe current state, screen-reader count/status, feed headings.
- **Preserve:** active request query, anonymous display behavior, support records, `pray_count` display, posting and un/praying workflows.
- **Technical risks:** current source performs support-record and count changes separately. Do not redesign this as a new business workflow; improve error feedback and assess atomicity separately.

### Komsel

- **Verified current UX:** group header, home/vision/mission/photos/members tabs, member details, photo upload and gallery. Data uses profile Komsel ID, `komsel`, `profiles`, `komsel_photos`, and `komsel-photos` storage.
- **Main goal:** understand group identity, connect with members, and see shared photos and group purpose.
- **Layout:** group identity header → accessible section navigation → selected section content. On home, feature purpose and a small member preview; do not bury core group information under decorative header art.
- **Interactions:** accessible tabs or simple section buttons; upload control with progress/error/success; member cards open an accessible detail dialog with focus return.
- **Responsive:** compact group header; member cards wrap naturally; gallery uses fluid grid; modal becomes a mobile sheet.
- **Accessibility:** keyboard-operable tabs/cards, dialog behavior, labelled upload input, useful image alt text.
- **Preserve:** current group membership, vision/mission, member profile display, photo upload and metadata, existing member modal.
- **Technical risks:** upload and metadata insert are separate operations; validate and communicate each step. Verify storage policy/permissions only through an authorized technical review; no claims about current RLS are made here.

### History

- **Verified current UX:** latest 30 check-ins with date/mood and expandable verse, reflection, question, and personal note.
- **Main goal:** revisit personal spiritual reflections.
- **Layout:** page heading and count → chronological list with mood and readable date → expanded reflection content.
- **Interactions:** button/disclosure per entry with expanded state; one open entry at a time is acceptable if retained; include loading, no-history, and retry states.
- **Responsive:** list rows wrap and expand within viewport; metadata can stack on narrow width.
- **Accessibility:** native disclosure/button, `aria-expanded`, meaningful headings, dates in text; loading and errors announced.
- **Preserve:** user-scoped query, descending order, 30-item limit, all displayed check-in fields.
- **Technical risks:** distinguish query failure from no results; avoid changing retention or pagination as part of UI work.

### Streak

- **Verified current UX:** current/longest streak, grace usage, 90-day calendar, and milestones based on loaded profile/check-in records.
- **Main goal:** understand consistency and celebrate progress without making a missed day feel punitive.
- **Layout:** current streak summary first, calendar visualization with textual summary, then milestone progression. Keep the streak supportive rather than gamifying spiritual wellbeing excessively.
- **Interactions:** calendar days are informational; show accessible date/check-in labels. Milestones are explanatory, not faux buttons.
- **Responsive:** calendar adapts to width; preserve touchable/legible cells; milestones wrap to two columns or list on small phones.
- **Accessibility:** text equivalent for calendar status; do not rely on color; readable labels and nonjudgmental copy.
- **Preserve:** streak fields, grace flag, check-in date source, milestone thresholds already encoded.
- **Technical risks:** query failure can resemble zero stats; date calculations must retain Asia/Jakarta intent. Do not change streak calculation rules in a visual phase.

### Profile

- **Verified current UX:** name and bio editing, avatar upload to `profile-photos`, email display, streak/check-in statistics, mood distribution.
- **Main goal:** maintain personal identity and view a concise reflection summary.
- **Layout:** identity/avatar and editable fields first; account email clearly read-only; statistics and mood distribution as secondary sections.
- **Interactions:** labelled avatar upload trigger, save feedback tied to successful persistence, upload progress, validation and preserved form input on error.
- **Responsive:** statistics can stack or become two columns; mood bar labels and values must remain visible on narrow screens.
- **Accessibility:** associated labels, file input trigger, meaningful avatar fallback, chart/list text equivalent.
- **Preserve:** profile fields and upload bucket/path, editable name/bio, current stats, mood categories.
- **Technical risks:** save path currently shows success without checking the update response; mood query has no explicit loading/error distinction.

### Virtual World shell

- **Verified current UX:** `WorldPage.jsx` full-screen world, header, Member status, two quick location buttons without click handlers, Back action, and location panel.
- **Main goal:** enter a recognizable shared AbbaYouth place and discover its community locations.
- **Layout:** map owns the viewport; compact header groups branding, functional location shortcuts, multiplayer status, visibility preference, and exit action without colliding with map status overlays.
- **Interactions:** quick location actions must focus/open the corresponding existing location or be restyled as noninteractive labels. Back control remains prominent.
- **Responsive:** avoid overlap among header, presence status, control legend, mobile D-pad, interaction prompt, and bottom safe area. World must be reachable from mobile app navigation.
- **Accessibility:** provide a DOM-based location directory and actions to select locations; controls are labelled; status updates announced at a useful cadence.
- **Preserve:** full-screen canvas, current world data, player, presence, location details, world exit path.
- **Technical risks:** overlay collisions require device verification; source-level positions indicate potential overlap but no runtime defect is asserted.

---

## 8. Virtual World Enhancement Blueprint

### Existing architecture and coordinates

- **Verified:** active map dimensions in `WorldMap.jsx`/`villageArt.js` are 3200×2200. `worldData.js` defines AbbaYouth Palem and Prayer Garden base locations, preset Komsel positions/roads, and generated positions for new Komsel rows. Optional `world_x`, `world_y`, `world_style`, `world_accent`, and `world_description` columns are supported with a fallback query.
- **Verified:** `player.js` handles movement, collision, nearest-location interactions, player drawing, and name tags. Collision includes world bounds and scene blockers.
- **Verified:** canvas input supports mouse pan/zoom/click, WASD/arrows, E to enter the nearest location, and a coarse-pointer D-pad. The player begins near the central area and camera follows after movement.
- **Verified:** private Supabase Realtime channel broadcasts position, direction, name, and Komsel label; local visibility preference is stored in local storage. Source sets a 40 remote-player rendering cap and stale timeout.
- **Verified:** prayer requests are mapped to world candle positions and refreshed periodically. `LocationPanel` fetches details for Komsel records and has a separate fixed display list.
- **Verified:** `worldConfig.js` contains another hard-coded coordinate set; static source inspection found active `WorldMap` data flow through `worldData.js`, not `worldConfig.js`. Confirm intent before any removal or migration.

### Design recommendations

1. **Environmental quality:** retain the hand-rendered Canvas art. Improve visual depth, path readability, edge/collision feedback, palette consistency, and scene layering in small changes to `villageArt.js`; preserve landmark identity and existing assets. Avoid adding large raster maps or replacing the scene with a generic tile set.
2. **Landmark consistency:** define a single source of truth for display name, coordinates, location kind, and accent within the current world data architecture. Ensure labels, collision, roads, map drawing, and detail panels all use resolved location objects. Do not force a data migration just to resolve the duplicate static list.
3. **Player/avatar:** preserve existing player coordinates and movement logic. Improve sprite readability at current zoom, add clear but restrained selected/online name tags, and ensure identity remains distinguishable without relying only on color. Any avatar customization is optional future scope, not required new functionality.
4. **Movement feedback:** provide clear direction/nearby-location cues, pressed state on mobile D-pad, and a calm interaction prompt. Avoid motion blur, screen shake, or continuous pulsing. Do not alter speed, collision boundaries, or interaction radius absent a demonstrated defect and explicit behavior review.
5. **Location discovery:** retain map hover/click and nearest-location E interaction; add a DOM directory or compact location list that lets keyboard/screen-reader users find and select the same current locations. Functional header shortcuts should focus the existing location and/or open its detail panel.
6. **Location panels:** use the shared dialog/sheet pattern, clear type/name/subtitle, structured detail, member and photo sections, loading/empty/error states, and a reliable close control. Maintain current group query and photo/member content.
7. **Online presence:** preserve privacy visibility toggle, current Realtime channel and payload semantics, online count, stale cleanup, and player cap unless reviewed. Make connecting/offline states understandable; announce status transitions without repeatedly reading position updates. Keep individual presence optional and visibly controlled.
8. **Mobile controls:** maintain D-pad direction control and pointer event model where it works; improve spacing, safe-area support, touch feedback, and interaction prompt placement. Keep pan/zoom and location selection discoverable. Verify on small screens and with keyboard/touch combinations.
9. **Accessible alternative:** add a semantic list of resolved locations with buttons such as “View Prayer Garden” or “Open Komsel …”; expose selected/nearby location and available actions in text. The map can be marked decorative only if equivalent discovery and entry actions are present.
10. **Reduced motion and performance:** honor reduced-motion for ambient water/light/tree/particle effects while retaining essential input response and presence. Pause nonessential animation when document is hidden; avoid redundant React state updates in the frame loop; scale canvas backing dimensions for device pixel ratio only after memory/performance testing.

### World technical risks to verify during implementation

- Location fields from the database need validation/clamping against map bounds before they drive camera, drawing, collision, and roads. This is a defensive recommendation; malformed production rows were not observed.
- Canvas device-pixel-ratio handling should be checked on actual high-density devices; a source-only audit cannot establish visible blur.
- Hidden-tab RAF behavior and animation cost should be profiled on lower-end phones; no measured performance issue is claimed.
- Confirm the location panel’s static list is necessary and not a source of drift before changing it.
- Verify the accessibility directory and canvas hit targets remain synchronized with the same resolved locations.
- Realtime policy and database configuration were not inspected. Do not infer an RLS/policy defect from client code.

---

## 9. Accessibility Strategy

### Semantic structure and keyboard

- Keep the existing header, main, and navigation landmarks; add a skip link to main content.
- Use links for navigation when URL navigation exists, otherwise buttons with section-current semantics. Desktop and mobile need equivalent destinations.
- Convert actionable `div`s in Prayer Wall, History, Komsel, and Profile to native controls. Keep noninteractive cards out of tab order.
- Use semantic forms and support Enter submission. Ensure all buttons define `type` where nested in forms.
- Add visible `:focus-visible` styling that is not removed by global input rules. Test full flows without a pointer.
- Use correct tabs pattern only if the interaction implements tab keyboard behavior; otherwise use ordinary buttons and a clearly labelled content region.

### Forms and feedback

- Associate visible labels with every input, select, textarea, and upload control. Use hints and validation messages linked via `aria-describedby`.
- Validate at the interaction boundary without changing backend/business constraints. Preserve user entries after recoverable failures.
- Use inline errors for field-level issues, section error panels for fetch failures, and toasts for completed noncritical actions.
- Expose loading, success, and error with status/live-region semantics; avoid announcing every background update.
- Announce check-in result updates and Realtime connection transitions at a useful, nonrepetitive cadence.

### Dialogs, visual design, and motion

- Member detail dialog: focus entry, Escape handling where safe, focus containment if modal, labelled heading, close control, return focus to opener.
- Meet text contrast on dark surfaces; do not convey mood, streak, or presence by color alone. Pair color with label, icon, shape, or text.
- Respect system reduced-motion across CSS, React timers, mascot, cursor, and Canvas 2D animation. Static imagery and map navigation remain available.
- Ensure custom cursor does not replace the native pointer or obscure control state.

### Canvas alternatives

- Provide DOM location navigation and action equivalents for map hit targets.
- Keep control instructions available as readable text, not only overlay graphics.
- Make D-pad buttons named “Move up/left/down/right,” expose pressed state, and ensure keyboard movement does not steal keys from controls or text fields.
- Do not expose rapidly changing coordinates to assistive technology; announce meaningful arrival/selection events.

---

## 10. Responsive Strategy

Breakpoints are design guidance; choose and verify values against actual content rather than treating them as device categories.

| Range | Expected behavior |
|---|---|
| Wide desktop (≥1200 px) | Full header navigation, comfortable content width, two-column Check-in where useful, world overlays kept clear of landmarks and each other. |
| Tablet (768–1199 px) | Content gutters reduce; check-in becomes stacked when columns become cramped; nav may compact or move secondary destinations into a visible menu; World remains full-screen with accessible overlay controls. |
| Mobile (<768 px) | Single-column content, 16–20 px gutters, touch targets, safe-area-aware bottom nav, no horizontal overflow, labels and status remain visible, dialog becomes sheet/full-height panel. Every feature remains reachable. |

### Navigation requirement

Current mobile bottom navigation contains Check-in, Prayer, Streak, Komsel, and Profile; **History and World are omitted in current source**. Future navigation must expose all seven sections. Preferred option: keep a small number of primary destinations visible and include a clearly labelled, keyboard/screen-reader accessible “More” menu containing History and World. Another acceptable design is a scrollable/expanded bottom navigation if it remains discoverable, does not shrink tap targets, and works with safe areas. Do not silently drop sections or rely on desktop-only access.

### Additional responsive checks

- Auth uses CSS media queries, not `window.innerWidth` in render.
- Forms use mobile-friendly font sizes and no clipped validation text.
- Cards, tabs, member grids, mood choices, and streak milestones wrap naturally.
- Toasts and World controls respect the bottom safe area and do not obscure actions.
- Check-in result text remains readable and scrollable on short landscape screens.
- Test virtual keyboard overlap on mobile forms and world controls at compact viewport sizes.

---

## 11. Technical Improvement Strategy

### Design foundation

- Consolidate resets, fonts, body defaults, colors, radii, focus, and global button/input behavior currently split between `index.css` and `design-system.css`.
- Retain CSS modules/files already used by mascots and motion where practical; move repeated inline patterns to scoped shared styles progressively.
- Keep `App.css` under review; it contains Vite starter styling and no import was found in the inspected source. Do not delete until reference and build behavior are verified.
- `zustand` and `motion` are listed dependencies, but source search in this pass found no imports. Treat as unresolved usage, not authorization to remove. Check package-level usage and intended future integrations before dependency decisions.

### Supabase reliability

- For every read, distinguish loading, empty success, and error. Offer retry where meaningful.
- For every mutation, check returned errors before clearing forms, incrementing visible stats, or showing success.
- Disable duplicate submissions during pending operations; preserve values on failure.
- Check storage upload and metadata insert/update separately and communicate partial outcomes.
- Avoid raw backend error strings where they reveal implementation detail; give clear user text and log safe technical context.
- Keep current query filters and data contracts stable in UI phases. Review atomicity/concurrency separately where multiple calls update one logical action.
- Do not infer or modify RLS, auth policy, schema, or realtime channel policy without direct evidence and a separately authorized backend scope.

### Rendering and maintainability

- Keep `WorldMap` canvas drawing in the custom renderer; avoid moving per-frame state into React.
- Profile frame rate, CPU, memory, and hidden-tab behavior before optimizing; use evidence-driven changes.
- Avoid continuous mouse-position state updates for decorative behavior where it is not visible or useful; test actual impact before changes.
- Consolidate duplicate Check-in presentation/business flow only after confirming `Dashboard`’s legacy functions are not externally used. Keep the active `CheckIn` contract stable.
- Do not remove `worldConfig.js`, `App.css`, dependencies, or components solely because static search suggests no import; first verify build, dynamic references, intended extension, and repository history if available.

---

## 12. Dependency-Aware Implementation Roadmap

The following roadmap is staged to make each change reviewable. Phase 2A is this document. No source code was changed as part of its preparation.

### Phase 2A — Design direction and specification

- **Objective:** establish design principles, palette, typography, component standards, page direction, World constraints, accessibility, and delivery phases.
- **Files:** `docs/design-direction-phase-2.md` only.
- **Dependencies:** source review.
- **Risk:** Low.
- **Deliverables:** this source-of-truth blueprint and acceptance criteria.
- **Verification:** check all requested sections are present; confirm no source files changed.
- **Rollback:** remove/revise the single blueprint if stakeholders change direction; no application rollback required.

### Phase 2B — Shared design foundation

- **Objective:** consolidate global tokens and establish semantic primitives/focus/motion rules without changing feature data flows.
- **Likely files:** `src/index.css`, `src/design-system.css`, `src/motion.css`, possibly a small shared style file; `src/App.css` only after usage verification.
- **Dependencies:** approved Phase 2A direction; agree exact final contrast-tested values.
- **Risk:** Medium–High because global CSS affects every route.
- **Deliverables:** one token source; type, spacing, surface, focus, button/input primitives; safe responsive shell primitives.
- **Verification:** compare all routes before/after at desktop, tablet, and mobile; check contrast and reduced motion; no feature logic changes.
- **Rollback:** keep foundation changes isolated and revert the CSS-only commit if cascade regressions occur.

### Phase 3 — Shared application shell and navigation

- **Objective:** apply header/content/bottom-navigation patterns and ensure all existing destinations are reachable.
- **Likely files:** `src/pages/Dashboard.jsx`, `src/components/PageWrapper.jsx`, `src/components/Toast.jsx`, shared styles.
- **Dependencies:** Phase 2B tokens and primitives.
- **Risk:** Medium.
- **Deliverables:** responsive navigation for all seven sections, current-page semantics, consistent content width, accessible feedback.
- **Verification:** desktop/mobile navigation audit; keyboard traversal; back/section-switch behavior; mobile safe-area review.
- **Rollback:** preserve current section IDs and handlers so the visual shell can be reverted without touching data behavior.

### Phase 4 — Authentication and member pages

- **Objective:** apply shared accessible forms, cards, tabs, disclosures, profile controls, loading/empty/error feedback to feature pages.
- **Likely files:** `Auth.jsx`, `CompleteProfile.jsx`, `CheckIn.jsx`, `PrayerWall.jsx`, `Komsel.jsx`, `Riwayat.jsx`, `Streak.jsx`, `Profil.jsx`, `CommunityMascot.jsx`/CSS, `AnimeCharacter.jsx`.
- **Dependencies:** Phase 2B; shared shell recommended before page polish.
- **Risk:** Medium–High because user workflows and Supabase feedback are involved.
- **Deliverables:** consistent page layouts, semantic interactions, robust pending/success/error states; current features preserved.
- **Verification:** run each workflow against appropriate development data/environment; verify database writes and failed-network behavior; keyboard and screen-reader checks; responsive review.
- **Rollback:** page-by-page increments; do not mix business rule changes with styling. Preserve old component boundaries until replacement is verified.

### Phase 5 — Virtual Community World enhancement

- **Objective:** polish Canvas world and overlays, add DOM location alternative, align location panel, improve mobile controls and reduced-motion/performance behavior.
- **Likely files:** `src/pages/WorldPage.jsx`, `src/world/WorldMap.jsx`, `LocationPanel.jsx`, `player.js`, `presence.js`, `worldData.js`, `villageArt.js`, possibly `worldConfig.js` only after verification.
- **Dependencies:** approved visual tokens and responsive overlay patterns; map data/behavior baseline.
- **Risk:** High due to custom rendering, collision, input, and realtime interactions.
- **Deliverables:** same 2D world with improved discovery, control clarity, detail panels, presence states, and accessible alternative navigation.
- **Verification:** regression walk through all known locations; collision and entry behavior; realtime two-user behavior; keyboard/touch; reduced motion; performance profile and high-DPI inspection.
- **Rollback:** keep rendering, input, location resolution, and presence changes in separable commits; revert visual overlays independently from player/data logic.

### Phase 6 — Accessibility, reliability, responsive hardening

- **Objective:** close remaining semantic, contrast, query/mutation feedback, duplicate-submit, and breakpoint issues across all features.
- **Likely files:** affected page components, shared components, CSS, and only specifically authorized API-call handling. Backend/schema files only under an explicit separate scope.
- **Dependencies:** completed UI phases so the full interface is available for audit.
- **Risk:** Medium–High where mutation behavior changes.
- **Deliverables:** documented keyboard, assistive technology, error, and responsive behavior; no silent false-success paths.
- **Verification:** automated accessibility scan if approved, keyboard walkthrough, relevant manual screen-reader checks, failure injection for requests/storage, viewport matrix.
- **Rollback:** isolate reliability changes by feature; preserve existing data contracts and logs needed to diagnose failures.

### Phase 7 — Testing and final verification

- **Objective:** verify no workflows/regressions were lost and that the final system matches this blueprint.
- **Likely files:** tests or verification docs only if separately authorized; no source changes expected unless a verified defect is found.
- **Dependencies:** Phases 2B–6 complete.
- **Risk:** Low for verification; higher if fixes are bundled without review.
- **Deliverables:** build/lint results, page and device matrix, accessibility outcomes, World movement/presence verification, known limitations.
- **Verification:** build and lint; auth/profile/check-in/prayer/Komsel/history/streak/profile flows; desktop/tablet/mobile; reduced motion and keyboard; Supabase failure-state review; two-client World presence.
- **Rollback:** fix only identified regressions in isolated changes; retain last verified state as rollback point.

---

## 13. Risks and Preservation Requirements

### Preserve throughout future implementation

- Supabase Auth flow, registration metadata, profile completion gate, and sign-out.
- Existing mood values and check-in result fields; current daily check-in and streak/grace business rules.
- Prayer request anonymity, support records, active status, and count display.
- Komsel membership, vision/mission, member listing/details, photo upload and gallery.
- History contents and existing record limits unless separately approved.
- Profile editing, avatar storage path, and displayed stats.
- World coordinates/data resolution, player movement, collision, location interaction, prayer candles, presence channel behavior, and world art assets.
- Indonesian language and community/church context.

### Risks to manage

- Global CSS consolidation can alter auth and feature pages unexpectedly; stage and compare.
- Current source uses substantial inline styling, so token adoption will be gradual; avoid broad find/replace style edits.
- Supabase mutation flows may currently report success without checking every error; make each user-visible success follow a verified operation.
- Separate requests for one logical action may partially succeed; UI must not hide this. Evaluate backend atomic operations separately rather than silently changing them.
- Fixed mobile navigation and world overlays may collide; test actual devices/viewports.
- Canvas changes can affect rendering, input, collision, and performance simultaneously; keep visual and simulation work separable.
- Existing world configuration and data sources overlap; do not delete or migrate until confirmed.
- This source review did not run the application or inspect database policies. Runtime assertions and policy conclusions remain out of scope.

---

## 14. Acceptance Criteria

The redesigned app is ready for final review when all of the following are true:

### Identity and consistency

- All pages use the AbbaYouth burgundy/plum/violet/soft-white identity with restrained coral and environment accents.
- DM Sans is used for interface text and Playfair Display is limited to editorial moments.
- One semantic token foundation controls background, surfaces, text, borders, spacing, radii, focus, and motion.
- Cards and gradients are used selectively; functional actions remain visually clear.

### Feature preservation

- Auth, profile completion, check-in, Prayer Wall, Komsel, History, Streak, Profile, and World remain functional.
- Existing Supabase tables, storage use, auth gate, user workflows, and check-in/streak rules are preserved unless a separate, reviewed change specifies otherwise.
- The existing Canvas 2D world, map concept, art, coordinates/data model, movement, collisions, location actions, and Realtime presence remain intact.

### Accessibility and responsive behavior

- All actions can be completed by keyboard with visible focus; interactive elements are semantic.
- Every field has a programmatic label and associated help/error text.
- Status, errors, dialogs, tabs/disclosures, and current navigation are exposed accessibly.
- Text and meaningful controls pass contrast review; no state depends on color alone.
- Reduced-motion preference is honored by page, mascot, ambient, and world decoration.
- All seven app sections are reachable on mobile; no content or action is hidden under fixed navigation or safe areas.
- The World provides accessible location discovery and control alternatives alongside the canvas.

### Reliability and quality

- Reads and writes have distinct loading, empty, success, and recoverable failure behavior as applicable.
- UI only reports a mutation as successful after the operation has succeeded; duplicate submission is prevented where needed.
- Auth, member pages, and world overlays work at desktop, tablet, and mobile sizes without horizontal overflow or overlapping controls.
- World movement, collision, location selection, prayer details, and multiplayer presence pass regression checks.
- Canvas and decorative animation are profiled on a representative phone and do not continue unnecessary work when hidden.

---

## Source Review Notes

Files directly inspected include `package.json`, `src/main.jsx`, `src/App.jsx`, all current `src/pages` JSX files, `src/components` JSX files, `src/index.css`, `src/design-system.css`, `src/App.css`, `src/motion.css`, `src/supabase.js`, `src/lib/ensureProfile.js`, and all files under `src/world`. The Edge Function source was reviewed for the current check-in request contract. `.env` was not opened. Supabase schema/policies and browser runtime behavior were not inspected.

Static searches found no Zustand or Motion imports in `src`, but this blueprint does not recommend removing either dependency. `App.css` and `worldConfig.js` appeared unreferenced by static import search; their status remains unresolved pending broader verification.
