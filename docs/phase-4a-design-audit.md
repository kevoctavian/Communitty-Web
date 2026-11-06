# Phase 4A — Full Application Design Audit & Proposal

**Status:** Read-only audit and design proposal. No Phase 4 application implementation is included.
**Scope:** Current React pages, shared components, navigation, the Canvas World interface, responsive styles, and existing interaction/data contracts.
**Brand constraint:** Preserve the supplied AbbaYouth Barat logo without altering its artwork, and retain the established burgundy, plum, violet, soft-white, coral, and natural World colors.
**Evidence labels:** **Observed** means visible in current source or the existing Phase 3C screenshots. **Proposal** means a design recommendation. Runtime behavior not exercised is called out rather than assumed.

## 1. Executive recommendation

The application already has a distinctive foundation: an illustrated community World, an expressive mascot, emotionally considerate check-in, and a dark plum/burgundy brand system. The visual gap is consistency between that newer shell and older feature screens that use one-off inline styles, blue-purple gradients, different card treatments, and inconsistent control semantics. Phase 4 should strengthen the common visual and interaction system around the existing feature components, not replace those features or their Supabase integration.

Recommended direction: a warm, premium community product with a calm plum canvas, readable soft-white text, burgundy and violet for selected states, restrained coral for warmth, and muted garden colors only where they explain World or mood content. Use DM Sans for functional reading; reserve the existing editorial serif treatment for short reflective headings. Let illustration and member content create personality; avoid stacking ambient effects behind dense forms or data.

The most visible immediate usability issues to address in a later implementation are inconsistent input and card patterns, controls implemented as clickable generic containers, weak semantic grouping for some form and dialog flows, the mobile World control/minimap collision, and mobile destinations being grouped behind “Lainnya.” Preserve existing functions while addressing them incrementally.

## 2. Tool and design research record

| Tool or reference | What was actually done | Useful findings and limits |
|---|---|---|
| Taste Skill (`design-taste-frontend`) | Read its installed `SKILL.md` in the previous Phase 3C work. | Applied as a reference for product-specific design, quiet feedback, and reduced-motion awareness. Its prescriptive marketing-page structure and palette rules are not a fit for this authenticated community app; they do not override AbbaYouth colors or its working UI. No Taste checker was run. |
| Web Design Guidelines skill | Read its installed instructions and fetched the current Vercel Web Interface Guidelines source in the previous Phase 3C work. | Applied semantic controls, field labels, visible focus, keyboard access, status announcements, reduced motion, image dimensions, touch sizing, and safe-area checks as audit criteria. Source: [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md). This was a source review, not a complete automated conformance test. |
| UI/UX Pro Max | Read the skill and its static `quick-reference.md` and `pro-rules.md`. Attempted its local search runner for a dashboard system and keyboard navigation. | Static guidance supports contrast, keyboard and screen-reader support, 44px-class touch targets, clear loading/errors, responsive layouts, and purposeful motion. The runner failed to start: Windows returned “Unable to create process … Access is denied.” No local search result is claimed. |
| 21st.dev CLI | Verified `21st` is installed and attempted two catalog searches for responsive dashboard navigation and accessible tabs. | Both searches returned “Not signed in. Run `21st login` or set TWENTYFIRST_TOKEN.” The catalog was unavailable, so there are no 21st component results or claimed inspiration. No login, install, or dependency change was attempted. |
| Playwright CLI and existing screenshots | Verified `playwright-cli` is installed. Reviewed the existing Phase 3C World, Check-in, navigation, and Auth screenshots from the prior Phase 3C work. | Screenshots confirm the official logo is legible in Auth and the app top bar; at 390px the More menu exposes History, Streak, and Profile, and page-level horizontal overflow was not observed in the recorded run. World controls overlap central artwork and the minimap sits near the lower edge. No new screenshot was created or existing screenshot modified for this audit. This is not a full live-app accessibility/device test. |
| Existing Phase 2 blueprint | Read `docs/design-direction-phase-2.md`. | Its direction already fits this proposal: community-first, incremental UI work, one semantic token foundation, preserved Canvas World and Supabase contracts, and no generic dashboard replacement. This Phase 4A document extends that direction and does not modify the existing blueprint. |

No dependency was installed. The app’s `.env` was not opened. No application source or existing document was modified for this audit.

## 3. Shared design foundation

### Visual system

- **Color:** Keep the existing plum background and raised surfaces, burgundy identity, violet interactive emphasis, soft-white primary text, and coral as a restrained warm highlight. Use natural greens/golds/blue only for meaningful garden, mood, or map content. Never recolor or crop the supplied logo. Verify text and control-boundary contrast against the final rendered surfaces.
- **Typography:** DM Sans for body, navigation, labels, and controls. Keep the editorial serif as a selective accent for brief reflective headings. Avoid tiny all-caps labels for essential instructions.
- **Spacing and surfaces:** Adopt a small, shared spacing/radius scale; distinguish a content surface from its background without adding a card around every item. Keep one clear primary action per task section, with secondary actions visibly quieter.
- **Iconography:** Use one coherent icon family for controls. Current emoji and varied Unicode symbols are expressive but inconsistent in shape and baseline; keep expressive emoji in content where they carry meaning, not as the only indicator of a feature or action.
- **Motion:** Use short, interruptible state transitions for selection, submit, disclosure, and navigation. Keep decorative movement subtle and stop or simplify it for `prefers-reduced-motion`. Do not rely on hover to expose an action.
- **Responsive:** Design for narrow phones first, then expand content width and density. Use safe-area insets for fixed bars, allow text zoom, and ensure fixed navigation or overlays never cover a focused control or page content.

### Shared components actually used

| Component | Current role and observed concern | Proposed improvement |
|---|---|---|
| `PageWrapper` | Wraps Prayer Wall, History, Streak, Komsel, and Profile. Adds page entry behavior; Check-in has its own layout. | Make the wrapper the shared page frame for title spacing, content width, page background, and reduced-motion behavior. Keep feature-specific content and data fetching in each feature. |
| `Toast` | Announces dashboard feedback and provides an auto-dismiss path. The installed lint baseline reports a missing `onClose` dependency in its effect. | Use a polite status region, clear concise message, adequate reading time, a keyboard-reachable dismiss control if present, and reduced motion. Do not make transient toast the only report of a failed data operation. |
| `AnimeCharacter` | Used by Check-in; animated SVG character changes expression and tracks pointer/mouse state. | Keep expression changes tied to the selected mood; avoid making pointer tracking necessary to understand the page. Reduce or stop float, blink, and tracking effects when reduced motion is requested. Keep the character decorative or provide one concise label, not repeated narration. |
| `AtmosphericBg` | Dashboard-wide canvas atmosphere responds to mood. | Retain as a subtle supporting layer; ensure it never competes with feature text, can pause/reduce, and does not continue drawing while hidden or when reduced motion is enabled. |
| `CustomCursor` | Dashboard-wide custom pointer treatment. | Limit it to fine-pointer devices, keep it out of controls and text, and disable for touch, keyboard-only use, and reduced motion. Native cursor and focus feedback must remain understandable. |
| `CommunityMascot` | Auth illustration changes expression based on focus/mode; already exposes a role and label. | Preserve the character and its supportive role, ensure the logo and mascot have separate visual space, and honor reduced motion. Avoid announcing frequent focus-driven expression changes as live status. |
| `WorldPage` / `WorldMap` / `LocationPanel` | Canvas world, movement and location selection, presence, touch pad, and location detail panel. | Keep the illustrated World and all existing controls/data. Improve mobile overlay placement and create a keyboard/screen-reader-friendly location list or equivalent controls alongside the canvas. See World proposal below. |

`AnimeCharacter`, `AtmosphericBg`, `CustomCursor`, `PageWrapper`, and `Toast` are imported by active pages. `CommunityMascot` is used by Auth. `src/components/AnimeCharacter.jsx` is not the same component as the Auth mascot.

## 4. Page-by-page proposal

### 4.1 Auth — Login and Register

- **Observed:** The current Auth view is a branded two-column composition with a mascot and logo beside a form card. Login/Register share a mode switch. Inputs have visible labels; password visibility is a labeled button; feedback uses a polite status region. The screen uses a dark plum surface and the supplied logo. On a short desktop viewport, Register content extends below the fold and requires vertical scrolling.
- **Visual problems:** The form is strong as an isolated surface but the desktop composition is tall, and a mobile header compresses logo, mascot, and brand copy together. The submit feedback is generalized rather than field-specific. Registration’s komsel list depends on a live query and needs loading/error/empty feedback.
- **Direction and hierarchy:** Keep the official logo as a small, contained identity mark with whitespace; retain the mascot as a secondary welcome cue. Lead with the form heading, one-line purpose, mode switch, labeled fields, inline feedback, and submit action. Avoid adding more decorative brand marks.
- **Component changes:** Standardize field, select, password toggle, mode-switch, disabled/loading, error, and success states. The segmented mode control must remain keyboard-operable and expose its selected state. Keep logo alt text and visible text brand name separate.
- **Responsive behavior:** Desktop can use a compact brand/mascot column and bounded form width. On mobile, reduce or simplify mascot display before shrinking fields; allow the page to scroll with safe-area padding. At 320px, ensure register fields and footer fit without horizontal overflow.
- **Meaningful interactions:** Login/Register mode switch; email/password entry; password visibility; registration name and Komsel choice; submit and async feedback. Preserve the current sign-in and registration flow.
- **Accessibility:** Keep labels programmatically associated, preserve password-manager autocomplete and paste, associate field-level errors/help with inputs, announce async outcomes, and maintain focus after validation. Do not turn logo or mascot into unlabeled controls.
- **Business logic to preserve:** `supabase.auth.signInWithPassword`; `supabase.auth.signUp` with existing `nama` and `komsel_id` metadata; Komsel options query; no direct unauthenticated profile insert; existing verification message behavior.

### 4.2 Complete Profile

- **Observed:** A centered, inline-styled profile completion card collects name and Komsel, queries Komsel choices, inserts the current user profile, and calls `onDone` when insertion succeeds or hits duplicate key `23505`.
- **Visual problems:** It does not share Auth’s visual system. The name and select have no explicit labels or `name` attributes; validation text is not announced as a status; errors are inline but not associated to the fields. Loading and query failure states are unclear.
- **Direction and hierarchy:** Treat this as the continuation of sign-up: same logo/brand treatment, compact form card, clear “Lengkapi profil” title, brief reason, two labeled fields, inline error, and one save action.
- **Component changes:** Reuse the Auth field, select, feedback, and button patterns without changing the insert semantics. Add visible loading/empty/error presentation for the Komsel list.
- **Responsive behavior:** Single column, full-width controls, 16px minimum input text, safe-area padding, and vertical scroll on short screens.
- **Meaningful interactions:** Name input, Komsel select, submit, saving state, validation/error message, completion callback.
- **Accessibility:** Explicit labels and autocomplete/name; `role="status"` or alert semantics appropriate to message urgency; keyboard focus and visible focus ring; associate validation with affected controls.
- **Business logic to preserve:** Existing `profiles` insert shape (`id`, trimmed `nama`, `komsel_id`), duplicate handling, and `onDone` callback.

### 4.3 Dashboard / Check-in

- **Observed:** The Check-in page uses an editorial two-column layout, mood buttons, optional 500-character journal, a custom character, date/greeting, async check-in result content, and existing daily/streak logic. The mood choices are native buttons with `aria-pressed`. Existing screenshots show the mobile character consumes a substantial vertical area before the interaction is complete.
- **Visual problems:** Emotion/character display and interaction side compete for first attention on a phone. Supporting labels and counters are small. Mood selection is visually differentiated but should not rely on color alone. Decorative character/cursor motion can distract during reflection.
- **Direction and hierarchy:** Lead with the personal greeting and one question. Put the six mood choices next, journal second, and the single submit CTA last. Keep the character expressive but subordinate to these controls. On the result state, give reflection/verse and next action a clear reading order.
- **Component changes:** Reuse the shared page title, mood-choice, textarea/counter, button, result, and loading patterns. Distinguish selected mood with shape/border/check plus text, not hue alone. Make counter readable and expose its value to assistive technology.
- **Responsive behavior:** On mobile, use a compact character placement or move it below the mood choices; use a two-column mood grid at narrow widths and three columns when space permits. Avoid forcing the character above the actionable form. Keep the submit action reachable above bottom navigation when practical.
- **Meaningful interactions:** Select one mood; edit optional note; submit only after mood selection; wait for current daily status; show result; update mascot mood; show streak toast. Loading/disabled and already-checked-in states must stay explicit.
- **Accessibility:** Every control must be labeled; status/result transitions announced; preserve keyboard selection order; do not rely on cursor or animation; support reduced motion. Ensure focus is not hidden by fixed nav.
- **Business logic to preserve:** Existing mood identifiers, check-in fields, daily duplicate check, verse/reflection result parsing, profiles streak/grace/longest-streak updates, and update callback.

### 4.4 Prayer Wall

- **Observed:** The page queries active `prayer_requests`, loads the current user’s `prayer_supports`, provides a textarea, anonymous toggle, submit, empty state, and a “Doakan/Sudah mendoakan” action with count. Prayer support and count are persisted through Supabase. The anonymous toggle is currently a clickable `div` nested in a `label`; the textarea has no associated label. The list has a visual empty state but no explicit loading/error state.
- **Visual problems:** Submission and list cards use individual inline styles and familiar but inconsistent gradients. Privacy choice is visually checkbox-like but is not a native checkbox. The action count and success/error feedback need stronger state clarity.
- **Direction and hierarchy:** Start with a short invitation, a clearly bounded compose area, privacy choice beside submit, then a readable chronological list. Anonymity should be explicit before posting. Prayer card identity, timestamp, text, and action should have consistent hierarchy and spacing.
- **Component changes:** Use a labeled textarea, native checkbox/switch, standardized compose card, accessible prayer-support button with pressed state and count label, loading/error/empty states, and optional expandable long-text treatment only if needed.
- **Responsive behavior:** Single-column cards with comfortable padding; compose actions wrap cleanly on narrow screens; long prayer text wraps without pushing actions offscreen; keyboard focus remains visible.
- **Meaningful interactions:** Compose text; choose anonymous identity; submit prayer; pray/unpray; see current support state and count; list reload and empty state.
- **Accessibility:** Native checkbox and label; textarea label and optional help; loading/error/success announcements; button with `aria-pressed` or equivalent state and contextual count; ensure timestamps are understandable and not color-only.
- **Business logic to preserve:** Active request filter, user identity/anonymity values, current support lookup, support insert/delete, request count update, and current prayer data shape. Any future reliability changes to write/error handling need separate review.

### 4.5 Komsel

- **Observed:** Komsel loads profile, group details, members, and group photos; includes Beranda, Foto, Anggota, and Visi Misi tabs; uploads photos/captions; opens a member detail modal. Several buttons/tabs are native buttons, but the upload affordance and member cards are clickable `div`s. The modal is a clickable overlay without dialog semantics or keyboard dismissal. Older inline styles use blue-purple gradients inconsistent with the current brand.
- **Visual problems:** This page has the clearest palette and component-family mismatch. Tab states are mostly visual. Photo upload is not keyboard accessible as a `div`, member details are not exposed as buttons, and modal focus management is absent. Fixed three-column photo grid and two-column member grid may become cramped.
- **Direction and hierarchy:** Use a group identity header with member count, a clear tab row, and one consistent content surface per section. Keep member photos and group gallery as the visual focus. Replace blue-purple with the approved plum/violet/burgundy family while allowing member photography to provide color.
- **Component changes:** Use semantic tablist/tabs with selected state and panel relationships or a simple button group with clear pressed state. Make upload a labeled drop/select button connected to file input. Make member cards buttons. Use a semantic dialog with title, close button, Escape support, focus containment/return, and backdrop behavior. Standardize empty/loading/error states.
- **Responsive behavior:** Tabs horizontally scroll only when necessary with visible cues and keyboard access; photo grid can adapt 2–3 columns; member list becomes one column on small screens; modal fits viewport and scrolls internally without hiding close action.
- **Meaningful interactions:** Switch tabs; enter caption; select/upload photo; browse gallery; open member details; close modal via button, Escape, and backdrop where appropriate.
- **Accessibility:** Native upload activation; meaningful alt text for group/member photos (empty alt only when decorative); keyboard-operable member cards; dialog labeling and focus; ensure tab selection is not color-only; announce upload progress and errors.
- **Business logic to preserve:** Existing `profiles`, `komsel`, and `komsel_photos` reads; `komsel-photos` storage bucket, object path, public URL handling, insert fields, current membership behavior, and member profile details.

### 4.6 History (`Riwayat`)

- **Observed:** Fetches up to 30 recent check-ins, shows mood/date and a preview, and expands a row to reveal verse, reflection, prompt, and journal. Expansion is currently implemented as a clickable `div`, with no `aria-expanded` or keyboard operation.
- **Visual problems:** Dense metadata and small captions reduce scanability. Expanded content appears nested inside the same row, but state and disclosure affordance are not available to assistive technology. No explicit error state is visible.
- **Direction and hierarchy:** Use a chronological timeline/list with date grouping or clear date/mood line, a concise preview, and a visible disclosure control. Expanded reflection should read as a calm editorial panel, not another unrelated card.
- **Component changes:** Use a button for disclosure with `aria-expanded` and `aria-controls`; add empty/loading/error states; preserve `Intl` locale and time-zone clarity. Keep entries as list items with headings.
- **Responsive behavior:** Single-column list, no two-axis scrolling, text wraps and journal contents do not truncate in expanded state; spacing adapts without shrinking touch targets.
- **Meaningful interactions:** Expand/collapse each record; retain one open item or allow independent expansion consistently; no filters are currently present, so do not add filter controls without product need.
- **Accessibility:** Keyboard disclosure, state announcement, meaningful date labels, heading hierarchy, readable focus and long-text wrapping.
- **Business logic to preserve:** `checkins` query, user filter, descending order, 30-record limit, timestamp formatting, and rendered check-in fields.

### 4.7 Streak

- **Observed:** Loads current/longest streak and grace state from `profiles`, up to 365 check-in timestamps, derives a 90-day calendar, and presents milestone cards. Calendar cells are `div`s with `title`; milestones are informational, not interactive.
- **Visual problems:** The calendar communicates attendance mainly by color; its day cells are tiny and not exposed as a meaningful calendar/grid to assistive technology. Fixed three-column statistics/milestones can be too narrow on a phone. Grace state and milestone descriptions rely partly on low-opacity text.
- **Direction and hierarchy:** Celebrate continuity without making a missed day feel punitive. Lead with the current streak and a supportive explanation; present a labeled activity history; place milestones below with clear earned/upcoming states and supportive copy.
- **Component changes:** Use a responsive calendar/heatmap with a text equivalent or accessible day list, date labels, and more than color to indicate check-in. Make stats labels and numbers readable. Milestones should be explicitly informational unless a real action is introduced.
- **Responsive behavior:** Calendar adapts cell size and labels to width, with a list/table alternative where a 90-cell grid cannot be read; stats can stack two/one columns; milestones stack to two/one columns.
- **Meaningful interactions:** No current buttons, tabs, filters, or interactive milestones. Calendar hover/title is descriptive only. Do not invent clickable milestone actions.
- **Accessibility:** Provide accessible day and check-in status, avoid color-only encoding, adequate text contrast, readable stat labels, and reduced motion for decorative effects.
- **Business logic to preserve:** `profiles` streak fields, 365-record query, 90-day display window, Indonesia/Jakarta calendar basis, grace state, and milestone thresholds/descriptions.

### 4.8 Profile (`Profil`)

- **Observed:** Loads profile and check-in mood statistics; edits name and bio; uploads an avatar to `profile-photos`; shows email and stats. Avatar and “Ganti foto profil” are clickable `div`s that activate a hidden file input. Labels are plain text `div`s instead of form labels. Save and upload outcomes are shown in text but not a live region; upload errors use `alert()`.
- **Visual problems:** Inline styles and blue-purple accents differ from the shell. Form labels are not programmatically associated. Avatar upload has no semantic button target, and the hidden input interaction needs keyboard-accessible activation. Stats layout is fixed three columns.
- **Direction and hierarchy:** Treat profile as identity first, editable details second, personal activity summary third. Show the avatar with a clear “Change photo” button and progress state. Keep email visually read-only but legible.
- **Component changes:** Shared labeled inputs/textarea, upload button, save action, inline status/error message, and responsive stats. Clarify the bio field purpose with neutral language. Validate upload failure and save completion explicitly.
- **Responsive behavior:** One-column form, stats reflow to 2 columns then 1, avatar retains a generous target, content width capped on desktop, no clipped bio or long email.
- **Meaningful interactions:** Choose/upload avatar; edit name and bio; save; see updated stats/feedback. Email is read-only, not an action.
- **Accessibility:** Use `<label>` elements; keyboard-accessible upload control; `aria-live` for save/upload status; use `aria-busy` during async work; meaningful avatar alt; clear disabled/loading states.
- **Business logic to preserve:** Profile select/update fields, `profile-photos` storage bucket/path and public URL, check-in mood aggregation, current stat meanings, and parent name update.

### 4.9 World

- **Observed:** `WorldPage` hosts the Canvas 2D map, player, location panel, online presence, show-self checkbox, touch D-pad, nearest-location E action, pointer drag/scroll hints, and location-specific entry buttons. World art and player simulation live in `world/`; Supabase data/presence is consumed by the existing map/presence utilities. Desktop/mobile screenshots from Phase 3C show the world and the mobile controls. At 390px the control card overlaps the lower central artwork, and the minimap approaches the bottom edge.
- **Visual problems:** The canvas is immersive but much of the location interface is canvas-only. Mobile control, panel, minimap, and bottom navigation compete for the same lower region. The World location panel and browser-level app bar need a consistent relationship. Text over art and small status labels can have variable contrast.
- **Direction and hierarchy:** Preserve the illustrated town and make the map itself the hero. Keep brand/navigation on a stable frame. Show controls as a collapsible, clearly labeled help panel that avoids the active landmark; place minimap and touch controls in reserved safe areas. Provide an accessible location directory parallel to canvas exploration.
- **Component changes:** Keep the Canvas renderer, world geometry, location records, movement/collision, candles, and presence system. Improve responsive positioning and contrast scrims. Make the location detail panel a labeled dialog/sheet with close/Escape/focus handling. Add a semantic list of location buttons, including direct entry actions for Church/Prayer Garden/Komsel. Ensure visibility checkbox has a proper label and online status is announced without noisy polling.
- **Responsive behavior:** Desktop may keep map and edge-aligned help/minimap. Tablet and phone reserve space for bottom nav and safe areas; controls should not occlude landmarks or entry prompts. Use a short bottom sheet for location detail on phones, with internal scroll and clear close control. At narrow widths, offer an always-available list/“locations” control so discovery does not depend on canvas precision.
- **Meaningful interactions:** Move by WASD/arrow keys; move through touch D-pad; pan/zoom map; click/select location; interact with nearest location via E or visible button; enter feature from location panel; show/hide own presence; inspect multiplayer status and prayer garden candles. Keep pointer/touch/keyboard alternatives explicit. Quick destination chips in the standalone `WorldPage` should either perform their advertised action or be removed from that standalone context; no inert button should look actionable.
- **Accessibility:** Canvas controls must not be the only way to locate or enter destinations. Provide keyboard-accessible location list, visible focus, reduced-motion support, non-color status labels, dialog semantics and Escape behavior, touch targets, and text description for map landmarks. Prevent global movement keys from intercepting input fields or assistive-technology shortcuts.
- **Business logic to preserve:** `resolveLocations`, dynamic Komsel mapping, world movement and collision, map zoom/pan, nearest interaction, prayer/candle integration, presence channel lifecycle and visibility state, online members, location selection and all feature-entry mapping. No Realtime or schema rewrite is proposed.

## 5. Desktop navigation proposal

**Concept: “Community masthead + destination rail.”** Keep the official logo in its existing compact, contained logo treatment, with visible “Komunitas Sel / Abbalove Youth” text. The logo remains a mark, never the only accessible name. Place the primary destinations in a single aligned navigation rail: World, Check-in, Doa, Riwayat, Streak, Komsel, Profil. Keep the “Keluar” action separated at the right edge; show streak as a labeled status badge rather than an unlabeled icon.

- Active destination: persistent underline or filled pill plus `aria-current="page"`; include a text label and a non-color cue.
- Hover/pressed: subtle surface shift and brief press response; no scale or position shift that moves neighboring controls.
- Keyboard: all destinations are native buttons while app state navigation remains in place; visible `:focus-visible`; logical focus order; Enter/Space activation; no hover-only content.
- Responsive desktop/tablet: retain all seven labels when space allows. At constrained widths, switch to a clearly labeled “Semua halaman” destination panel rather than compressing labels into icons or silently dropping destinations. Keep all page names listed in that panel and identify the current page.
- Transitions: short opacity/transform page transition only; do not move the header or reset focus unexpectedly. On navigation, place focus on the destination page heading or main landmark when appropriate.
- Preserve `navigate()` state behavior and current list of destinations. Add URL routing/deep linking only as a separately reviewed technical decision; it is not required for visual work.

## 6. Mobile navigation proposal

**Concept: “Four primary tabs + labeled all-pages sheet.”** Keep a bottom bar with World, Check-in, Doa, and Komsel as the highest-frequency actions. The fifth item is a labeled “Semua” control, not a mystery ellipsis. It opens a bottom sheet or compact popover containing the remaining destinations (Riwayat, Streak, Profil) and any primary page links for a complete, scannable directory. Mark the current destination both on the active tab and in the sheet. Keep the logo/name in the top masthead; do not duplicate the logo in every feature card.

- Sheet behavior: opens by tap/keyboard, announces expanded state, closes by Escape, close button, and selecting a destination; focus returns to the trigger when closed. It must not cover the trigger or the focused destination.
- Safe areas: bottom bar includes `env(safe-area-inset-bottom)` and content scroll padding; sheet respects top/bottom insets and internal scrolling.
- Touch feedback: target at least 44px, visible pressed state, enough separation, and a non-color active marker. Do not shift tab positions on selection.
- Responsive behavior: use the full label set at 320–430px without horizontal overflow; if labels need compact treatment, preserve visible text and move destinations to the sheet rather than truncating. At tablet widths, choose one consistent breakpoint based on actual layout fit rather than hiding nav solely at a desktop-oriented threshold.
- “No hidden destinations” means no feature is removed, represented only by an unexplained icon, or reachable only by gesture: every destination is named in the persistent tabs or the explicit “Semua” directory.

## 7. Comprehensive interaction inventory

| Page / area | Element | Expected interaction | Existing behavior (source review) | Proposed improvement |
|---|---|---|---|---|
| Auth | Masuk / Daftar switch | Change form mode and selected state | State switch; clears message; `aria-pressed` buttons | Preserve; use coherent segmented-control semantics and visible keyboard focus |
| Auth | Name and Komsel fields | Enter registration name and choose group | Controlled fields; Komsel list query | Preserve; loading/empty/error list states and associated validation |
| Auth | Email and password | Enter credentials | Controlled inputs; correct email/password autocomplete | Preserve; retain paste/password-manager support and field-level errors |
| Auth | Password visibility | Show/hide password | Labeled button with `aria-pressed` | Preserve; maintain focus, adequate hit target and clear state |
| Auth | Submit | Login or register | Calls existing Supabase Auth methods; disabled/loading; status message | Preserve contracts; present actionable errors and no false success |
| Complete Profile | Name / Komsel | Complete required values | Inputs/select; validation before insert | Add associated labels/help and inline validation state |
| Complete Profile | Save | Insert profile and call `onDone` | Inserts `id`, trimmed name, Komsel; duplicate key treated as completion | Preserve; announce saving/error/completion, prevent duplicate submit |
| Dashboard shell | Desktop page buttons | Navigate among seven pages | State navigation; `aria-current` | Keep all destinations visible or in explicit named directory; add focus and pressed feedback |
| Dashboard shell | Mobile tabs | Navigate World, Check-in, Doa, Komsel | Four buttons; selected state | Preserve primary set; improve selected cue, touch area and safe-area spacing |
| Dashboard shell | “Lainnya” | Open secondary-page choices | Toggles group for History, Streak, Profile; Escape closes/focuses trigger | Rename to “Semua”; sheet/dialog semantics, focus handling, outside close, current-page status |
| Dashboard shell | Back to World | Return to World | Button calls `navigate('world')` | Preserve; keep visible in feature header and ensure focused/scroll position behavior is predictable |
| Dashboard shell | Keluar | Sign out | Calls `supabase.auth.signOut()` | Preserve; show async progress/error if needed; keyboard target and focus behavior |
| Dashboard shell | Streak badge | Read current streak count | Visible only above zero; `aria-label` includes count | Preserve; distinguish a status from a button and announce updates contextually |
| Check-in | Mood choices | Select one mood | Six buttons; `aria-pressed`; selection updates mascot mood | Keep; add shape/check cue and non-color state, use consistent touch targets |
| Check-in | Journal textarea | Write optional note up to 500 chars | Controlled value and counter | Preserve; label textarea and expose counter/help to assistive tech |
| Check-in | Submit check-in | Save mood/note and show result | Disabled without mood; saves check-in and updates streak/profile | Preserve business rules; explicit saving, success/error and already-completed states |
| Check-in | Character | Express selected mood and pointer response | Animated character follows cursor and changes expression | Keep as supporting decoration; reduced-motion/touch/keyboard-safe behavior |
| Prayer Wall | Prayer compose | Write request text | Textarea controlled; no explicit label | Add label, helper/length information only if product need; clear validation |
| Prayer Wall | Anonymous choice | Toggle identity disclosure | Clickable styled `div` within label | Replace with native checkbox/switch, programmatic state, and clear confirmation of anonymity |
| Prayer Wall | Share | Post prayer request | Inserts current user/text/anonymity; clears and reloads | Preserve data fields; show saving/error/success and avoid clearing on failed write |
| Prayer Wall | Doakan / Sudah mendoakan | Add or remove support | Inserts/deletes support and updates request count | Preserve; pressed state, contextual count label, pending/error feedback |
| Komsel | Tabs | Switch Beranda, Foto, Anggota, Visi Misi | Native buttons switch local state | Expose selected/tab panel relation, keyboard behavior and clear active marker |
| Komsel | Photo caption | Enter optional caption | Controlled input | Add programmatic label and visible focus |
| Komsel | Upload affordance/file input | Choose and upload photo | Clickable `div` invokes hidden input; uploads to existing storage bucket then inserts row | Use labeled native button/file control; announce upload progress and errors; keep storage contract |
| Komsel | Gallery image | View photo | Photos are rendered; cards themselves do not advertise an action | Keep decorative unless a real viewer is added; proper alt text and no fake affordance |
| Komsel | Member card | Open member detail | Clickable `div` sets selected member | Make a button with name/role; visible focus and selected detail |
| Komsel | Member detail modal | Close via button or backdrop | Overlay click closes; inner click stops propagation; no dialog role/Escape | Add dialog semantics, labeled title, Escape, focus containment/return; preserve details |
| History | Check-in row | Expand/collapse record details | Clickable `div` toggles selected record | Native disclosure button with `aria-expanded`/`aria-controls`, keyboard and visible state |
| History | Expanded record | Read verse/reflection/prompt/note | Conditional content; no action controls | Keep informational; strong heading and long-text readability |
| Streak | Calendar day | Inspect whether a check-in occurred | 90 decorative `div` cells with `title`; no click behavior | Do not invent click. Provide text equivalent, date/status labels and non-color encoding |
| Streak | Milestone card | Read earned/upcoming milestone | Informational cards only | Keep informational; clearer earned/upcoming text and contrast; no dummy action |
| Profile | Avatar / change photo | Choose avatar file | Clickable `div`s open hidden file input | Use one semantic upload button with keyboard access, progress and error/status |
| Profile | Name and bio | Edit profile | Controlled inputs; plain text labels are separate `div`s | Associate real `<label>` elements and preserve current fields |
| Profile | Email | Read-only account email | Disabled input | Keep read-only and legible; clarify that it cannot be changed here |
| Profile | Save profile | Persist name/bio | Updates profile, updates parent name, displays message | Preserve; status announcement and explicit failure handling |
| World | Canvas movement | Move player with WASD/arrow keys | Global key listener maps keyboard movement | Keep; ignore editable controls and preserve browser/screen-reader shortcuts |
| World | Touch D-pad | Move player by press/hold | Pointer down/up update movement; touch controls are visible on touch | Keep; ensure cancellation/release handling, large targets, non-blocking layout |
| World | Pan / zoom | Explore map | Drag pans; wheel scroll zooms | Keep; provide visible alternatives and avoid trapping page scroll on touch |
| World | Location selection | Select a landmark | Canvas click selects location; proximity/key interaction available | Add accessible location directory/buttons as equivalent; preserve hit behavior |
| World | E / “Masuk — location” | Enter nearest location or open destination | E key and visible prompt call interaction ref | Keep both; expose location name/action in accessible text; avoid movement-key interference |
| World | Location panel | Read description, member/gallery content; enter feature | Close and feature buttons; panel content queries Supabase | Preserve; semantic dialog/sheet, Escape/focus and scroll behavior; announce loading/error |
| World | Show me checkbox | Toggle own visible presence | Labeled checkbox changes presence visibility | Preserve; keep current label/state and announce online/offline meaning |
| World | Online status | Read member/network state | Text status and online count appear when session exists | Keep text label; do not encode status by dot color alone; avoid excessive announcements |
| World | Standalone quick destination chips | Go to named World locations | Buttons in non-embedded WorldPage have no click handler | Wire only if that standalone route is in scope, otherwise remove the inert affordance; do not leave fake actions |
| Shared | Toast | Read transient feedback / dismiss | Dashboard uses timed Toast; hook dependency warning exists | Polite live region, accessible dismissal, adequate duration, reduced-motion behavior |
| Shared | Page wrapper | Read page transition | Wraps five feature pages | Keep transition subtle and reduced-motion aware; no hidden content during entry |
| Shared | Atmospheric background/custom cursor | Ambient mood/pointer feedback | Background canvas and pointer treatment render at dashboard shell | Decorative only; disable/reduce for touch, reduced motion and hidden pages; never obscure focus |

## 8. Accessibility and responsive acceptance recommendations

These are proposed criteria for a later implementation and verification pass, not claims that the current app passes them:

1. Every input, textarea, select, switch, file picker, and read-only field has a programmatic name; help and errors are associated with the affected field.
2. Every action uses a native button or link as appropriate. Generic containers are not the sole click target for a profile upload, member card, history disclosure, anonymous control, or canvas destination.
3. All flows work by keyboard with visible focus, logical order, Escape handling where a panel/dialog opens, and focus restoration after close/navigation.
4. Current page, selected mood/tab, pressed prayer-support state, upload progress, result, success, and recoverable errors are conveyed with text/state semantics in addition to color.
5. Body text, muted text, controls, focus rings, and meaningful boundaries are contrast-checked on actual plum/surface compositions. Do not use opacity alone to mark required information as secondary.
6. Touch targets meet a generous mobile target (aim for 44×44 CSS px or larger for primary controls), with spacing and safe-area clearance. No control is covered by the bottom bar or minimap.
7. At 320, 360, 390, 768, 1024, and 1280px widths, content has no horizontal overflow; check portrait, landscape, 200% zoom, and text enlargement. Long names, user-generated text, and small screens must remain usable.
8. `prefers-reduced-motion` stops/simplifies page, character, atmosphere, cursor, toast, and World decorative animation without hiding content or removing selection feedback.
9. Canvas controls have semantic alternatives. Movement keys do not override text entry or browser/screen-reader shortcuts. World navigation works without precision tapping or dragging.
10. Dialogs and sheets have labeled headings, focus management, close affordances, Escape support, and internal scrolling where needed.

## 9. Preserve these business and data behaviors

- Auth: current sign-in, sign-up, registration metadata, verification feedback, and profile-completion gate.
- Check-in: mood IDs, duplicate/daily rules, note/result fields, verse/reflection data, streak/grace behavior, and profile updates.
- Prayer: active request query, anonymity fields, support records, count display, and author identity behavior.
- Komsel: group/membership relationships, group profile fields, member details, photo storage bucket/object path, and photo record shape.
- History and Streak: current user filters, query limits/order, date/time-zone behavior, 90-day view, 365-read limit, grace and milestone meanings.
- Profile: current profile fields, avatar bucket/path/public URL, mood aggregation, and parent name state.
- World: existing Canvas artwork/renderer, world data and coordinates, movement/collision, locations and feature mappings, candles/prayer content, presence channel and visibility.

Do not change Supabase schema, RLS, query contracts, auth behavior, storage layout, Realtime architecture, or the World simulation as part of visual implementation without separate review.

## 10. Recommended Phase 4 implementation order

1. **Shared foundation:** confirm tokens against the approved palette and logo; standardize type, spacing, surfaces, buttons, fields, focus, status, and motion. Avoid unrelated global rewrites.
2. **Shell and navigation:** implement the agreed desktop rail and mobile destination sheet; preserve all seven destinations, state navigation, sign-out, active state, and World back action.
3. **Form baseline:** bring Complete Profile and Auth into one accessible field/feedback pattern, preserving current Auth contracts.
4. **Daily reflection flow:** standardize Check-in mood controls, journal, result, and status; verify daily/streak behavior remains unchanged.
5. **Community features:** update Prayer Wall and Komsel semantics, upload feedback, tabs, and member dialog while keeping queries/storage writes intact.
6. **Personal history:** update History, Streak, and Profile; prioritize date/calendar accessibility, responsive stats, labels, and upload/save feedback.
7. **World follow-up:** do a narrowly measured mobile controls/minimap placement pass after the shell is stable; retain renderer, controls, and presence architecture. The known overlay collision can be scheduled as a focused World task.
8. **Verification:** review every feature at desktop/tablet/mobile, keyboard-only and reduced-motion states; validate async success/failure and data contracts; compare against the baseline lint findings rather than changing unrelated code.

**Phase boundary:** This document is the Phase 4A audit and proposal only. No Phase 4 source implementation is authorized or included.
