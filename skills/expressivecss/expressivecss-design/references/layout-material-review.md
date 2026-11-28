# Navigation, actions and sheets

Reviewed on 2026-09-13. Google evidence covers the linked rendered prose and textual measurements. Collapsed token tables, image-only measurements, full visual parity, native zoom and spoken assistive-technology output remain unverified. dp values are design references, not automatic CSS-pixel conformance.

Read the linked component guide for the ExpressiveCSS 0.16.0 markup and API contract. RoutePlate runtime assets may differ. The [capability roadmap](../../references/capability-roadmap.md) records source pins and scoped browser results.

## Contents

App bar, Icon buttons, Button groups, Split button, Floating action button, Panes, Scaffold, Drag handle, Bottom sheet, Side sheet.

Each section lists the relationship, reviewed sections, requirements, and framework comparison, then any verification, feature, or integration gap and the mapped browser scope. Read only the selected component's section.

## [App bar](../../components/app-bar.md)

Relationship: component. Sources: [overview](https://m3.material.io/components/app-bars/overview), [specs](https://m3.material.io/components/app-bars/specs), [guidelines](https://m3.material.io/components/app-bars/guidelines), [accessibility](https://m3.material.io/components/app-bars/accessibility).

Reviewed sections: Overview; Specs; Guidelines; Accessibility. Reviewed again on 2026-11-28.

Requirements: The bar describes the current page: Back or Menu, a headline, images and 1–2 essential actions. It may also hold global controls such as search or notifications. Other page actions belong in a toolbar. Choose small, medium flexible, large flexible or search; the baseline medium and large bars are no longer recommended, and the flexible ones are shorter, wrap to multiple lines and can hold images. On scroll, fill the bar to separate it from the body. A bar may scroll off and back with a second bar of controls, such as a row of chips. Assistive technology must name the current page, reach every action and navigation control, and keep access to the actions while content scrolls.

Framework comparison: Native header/nav markup and the AppBar runtime implement collapse, search and hiding on scroll (`header.hide-on-scroll`, which carries a chip row in the header with it). Every bar is pinned and fills with `surface-container` once content scrolls under it; `header.transparent` stays clear and gives icon actions a tonal container instead. The search sits on `surface-container`, steps to `surface-container-highest` on scroll, and fills the space up to 312dp, then half of it. Images replace a small headline or sit above a flexible one. Flexible headlines wrap to two lines. Single-line advice for small bars does not apply to flexible multiline headings.

Feature gap: Hiding follows the window's scroll, so a bar in a scaffold, whose pane scrolls, stays shown. The image height is 32dp because the spec draws it without a number. Next check: Follow the scaffold pane's scroll for hiding, and measure the image against the Figma kit.

Verification gap: Native zoom, screen-reader announcements, contrast themes and physical mobile keyboard behavior are not checked. Next check: Run the App bar/search fixture in the accessibility manual-review checklist on real devices and assistive technology.

Mapped browser scope: Native search dismissal and reopening with focus order, focus ownership and teardown, and collapsed medium/large actions staying reachable at 320px with enlarged headings, RTL and both motion preferences (`tests/menu-field-browser.test.js`). `tests/app-bar-browser.test.js` also checks search width and scroll color, hiding on scroll with a chip row, the transparent bar's actions and image placement; it joins the roadmap once the recorded source revision includes it.

## [Icon buttons](../../components/icon-buttons.md)

Relationship: component. Sources: [overview](https://m3.material.io/components/icon-buttons/overview), [specs](https://m3.material.io/components/icon-buttons/specs), [guidelines](https://m3.material.io/components/icon-buttons/guidelines), [accessibility](https://m3.material.io/components/icon-buttons/accessibility).

Reviewed sections: Overview; Specs; Guidelines; Accessibility.

Requirements: Distinguish default and toggle controls, sizes, shapes and widths. Name each action and expose toggle state. Verify 48dp effective targets even for visually smaller sizes, and sufficient icon contrast.

Framework comparison: Sizes, shapes and toggle mappings exist. Measure effective targets around the 32px and 40px visual variants. Common buttons do not inherit icon-button modifiers.

Verification gap: Existing group checks cover selected icon colors and press shapes, not all standalone target sizes and disabled states. Next check: Measure XS/S effective targets and test named default/toggle controls outside groups.

Mapped browser scope: Filled icon button selected color and glyph fill inside a button group only. Icon children inside button group only.

## [Button groups](../../components/button-groups.md)

Relationship: component. Sources: [overview](https://m3.material.io/components/button-groups/overview), [specs](https://m3.material.io/components/button-groups/specs), [guidelines](https://m3.material.io/components/button-groups/guidelines), [accessibility](https://m3.material.io/components/button-groups/accessibility).

Reviewed sections: Overview; Specs; Guidelines; Accessibility.

Requirements: Choose standard or connected groups and optional, required, single or multiple selection deliberately. Verify press growth, shapes, 48dp targets and reachable unwrapped content. Google describes Tab between buttons, with no focus on the group itself.

Framework comparison: The runtime supports aria-pressed selection and adjacent-button press growth. The reviewed Google glossary contains an unrelated navigation-rail recommendation; the main guidance recommends connected button groups.

Verification gap: Existing geometry and keyboard checks do not cover every required-selection and overflow configuration. Next check: Exercise empty optional and required selection, disabled neighbors and constrained translated labels.

Mapped browser scope: Rendered group behavior; does not establish standalone common/icon-button parity. Example-only input, group toggle, preview/focus, save and bfcache-style remount behavior, themed treatments.

## [Split button](../../components/split-button.md)

Relationship: component. Sources: [overview](https://m3.material.io/components/split-button/overview), [specs](https://m3.material.io/components/split-button/specs), [guidelines](https://m3.material.io/components/split-button/guidelines), [accessibility](https://m3.material.io/components/split-button/accessibility).

Reviewed sections: Overview; Specs; Guidelines; Accessibility.

Requirements: Keep the leading default action distinct from the trailing additional-choices menu. Name both controls, expose the trailing expanded state, return focus after dismissal and verify separate 48dp effective targets.

Framework comparison: The Menu runtime owns the trailing trigger. Use the existing split markup and verify expanded state and focus; no additional split-button runtime is implied.

Verification gap: Full leading-action versus trailing-menu activation and Escape return are not directly mapped. Next check: Activate both halves with keyboard and pointer; verify expanded state and separate effective targets.

No browser check is directly mapped. Source and unit tests do not substitute for the concrete rendered check above.

## [Floating action button](../../components/fab.md)

Relationship: component. Sources: [overview](https://m3.material.io/components/floating-action-button/overview), [specs](https://m3.material.io/components/floating-action-button/specs), [guidelines](https://m3.material.io/components/floating-action-button/guidelines), [accessibility](https://m3.material.io/components/floating-action-button/accessibility), [overview](https://m3.material.io/components/extended-fab/overview), [specs](https://m3.material.io/components/extended-fab/specs), [guidelines](https://m3.material.io/components/extended-fab/guidelines), [accessibility](https://m3.material.io/components/extended-fab/accessibility), [overview](https://m3.material.io/components/fab-menu/overview), [specs](https://m3.material.io/components/fab-menu/specs), [guidelines](https://m3.material.io/components/fab-menu/guidelines), [accessibility](https://m3.material.io/components/fab-menu/accessibility).

Reviewed sections: Overview; Specs; Guidelines; Accessibility.

Requirements: Use one primary, non-destructive action. The 40dp FAB, sizeless extended FAB and speed dials are removed. Use a 56dp, medium or large FAB, an explicitly sized extended FAB, or a FAB menu. Choose primary, secondary or tertiary container roles instead of surface-colored FABs. The small extended FAB remains supported. Extended FABs have visible labels; FAB menus contain two to six labelled actions and must not hide focused controls.

Framework comparison: The source includes standalone sizes, extended FABs and .fab-menu. Speed dials have been removed. The runtime owns click state, inert closed actions and focus recovery.

Verification gap: Full visual parity and spoken assistive-technology output remain unverified. Next check: Review rendered variants and spoken labels before claiming full parity.

Mapped browser scope: Click state, hover inactivity, Tab, Escape, action activation, outside focus, reinitialization, reduced motion and narrow layout.

## [Panes](../../components/panes.md)

Relationship: pattern. Sources: [overview](https://m3.material.io/foundations/layout/canonical-examples/overview), [list-detail](https://m3.material.io/foundations/layout/canonical-examples/list-detail), [supporting-pane](https://m3.material.io/foundations/layout/canonical-examples/supporting-pane).

Reviewed sections: Canonical examples/List-detail and Supporting pane/Across breakpoints.

Requirements: List-detail uses one pane on compact windows, usually one on medium and two on expanded windows. Supporting content stacks below primary content on compact and medium windows, then sits alongside it on expanded windows. Preserve selection and scroll state.

Framework comparison: Below 840px the generic layout hides inactive panes, including supporting panes. This differs from stacked supporting content. The breakpoint, equal panes and three-pane layouts are framework choices.

Integration gap: Viewport rules at 840px override narrow-container collapse; compact supporting layouts hide rather than stack supporting content. Next check: Use an explicit application layout when both panes must remain visible; test actual container width, reading order, selection and scrolling.

Mapped browser scope: Example-only compact/detail switching, focus return, read state, breakpoint resizing and themed treatments.

## [Scaffold](../../components/scaffold.md)

Relationship: pattern. Sources: [overview](https://m3.material.io/foundations/layout/scaffold/overview), [bars](https://m3.material.io/foundations/layout/scaffold/bars), [rails](https://m3.material.io/foundations/layout/scaffold/rails), [panes](https://m3.material.io/foundations/layout/scaffold/panes).

Reviewed sections: Scaffold/Overview, Bars, Rails and Panes.

Requirements: Bars frame the top of the window, rails sit in the leading and trailing regions beside the panes, and panes hold the content. Keep navigation separate from contextual actions, one main landmark, and content clear of bars and rails.

Framework comparison: `.scaffold` places a header app bar across the top and a navigation rail, `main` and vertical toolbar below it, with region classes for custom content. The shell is window height and only the pane scrolls, as in Gmail on the web; Google prefers document scrolling unless panes scroll independently. Compact, medium and safe-area adaptations are not part of this first version.

Integration gap: Flexible app bars and back-to-top follow the window's scroll, so in a scaffold they stay expanded and hidden. Panes follow the window width rather than the pane region's. Next check: Make `main` a size container only when nothing fixed sits inside it; test landmark order and pane scrolling with a screen reader.

Mapped browser scope: Region boxes, pane-only scrolling, rail fill and expansion, the trailing toolbar, panes inside main, RTL, the app bar's pane-scroll fill, enlarged text, print, keyboard scrolling and landmark order.

## [Drag handle](../../components/drag-handle.md)

Relationship: related. Sources: [overview](https://m3.material.io/components/bottom-sheets/overview), [specs](https://m3.material.io/components/bottom-sheets/specs), [guidelines](https://m3.material.io/components/bottom-sheets/guidelines), [accessibility](https://m3.material.io/components/bottom-sheets/accessibility).

Reviewed sections: Bottom sheets/Accessibility: dragging alternatives and handle behavior.

Requirements: A decorative grip is not an operable control. Bottom-sheet guidance describes activation to cycle available heights; provide keyboard and non-drag pointer alternatives for any real drag operation.

Framework comparison: The generic grip supplies styling. The sheet button dismisses instead of cycling heights. Real resizing or reordering needs an operation with keyboard and non-drag pointer alternatives.

Integration gap: Standalone grip styling supplies no drag, resize or reorder operation. Next check: Provide a named operable control plus keyboard and non-drag pointer alternatives for the real operation.

No browser check is directly mapped. Source and unit tests do not substitute for the concrete rendered check above.

## [Bottom sheet](../../components/bottom-sheet.md)

Relationship: component. Sources: [overview](https://m3.material.io/components/bottom-sheets/overview), [specs](https://m3.material.io/components/bottom-sheets/specs), [guidelines](https://m3.material.io/components/bottom-sheets/guidelines), [accessibility](https://m3.material.io/components/bottom-sheets/accessibility).

Reviewed sections: Overview; Specs; Guidelines; Accessibility.

Requirements: Distinguish standard and modal sheets. Keep overflowing content scrollable, close actions reachable and height changes available without dragging. Verify the selected width and margin configuration against Google measurements.

Framework comparison: Native dialog and the shared drag handler provide dismissal, not height stops. The source uses its 600px medium breakpoint where Google describes a 640dp threshold; do not claim matching geometry.

Integration gap: The shared handle dismisses rather than cycling sheet heights; long-content and drag behavior are outside the new modal check. Next check: Use explicit close controls; separately verify reachable scrolling and any application-owned height changes.

Mapped browser scope: Each native dialog variant: modal containment, Escape, explicit close/return focus and nonmodal outside focus. No drag or long-content assertion.

## [Side sheet](../../components/side-sheet.md)

Relationship: component. Sources: [overview](https://m3.material.io/components/side-sheets/overview), [specs](https://m3.material.io/components/side-sheets/specs), [guidelines](https://m3.material.io/components/side-sheets/guidelines), [accessibility](https://m3.material.io/components/side-sheets/accessibility).

Reviewed sections: Overview; Specs; Guidelines; Accessibility.

Requirements: Use standard or modal sheets for optional supporting content. Mirror the trailing edge in RTL, avoid horizontal scrolling and provide an accessible close action separate from dragging.

Framework comparison: The contract supports native show/showModal and shared dragging. Supply a named close action that works without dragging.

Verification gap: Native modal/nonmodal focus is checked; start-docked RTL drag direction and long-content fit remain unverified. Next check: Test the actual RTL edge, drag alternative, enlarged labels and reachable close action.

Mapped browser scope: Each native dialog variant: modal containment, Escape, explicit close/return focus and nonmodal outside focus. No drag or long-content assertion.
