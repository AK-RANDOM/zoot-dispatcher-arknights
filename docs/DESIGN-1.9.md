# ZOOT Squad Dispatcher 1.9.x design

This guide describes the approved design through 5F.29. The private project workboard remains authoritative for implementation and release status.

## Challenges and sharing

- Keep the curator private. Publish finalized Standard and IS calendars monthly to the public zoot-challenges repository. Public files may reveal upcoming days. The app unlocks them at EN reset, 11:00 UTC.
- Check for current operator data before fetching new months. Preserve bundled content and previously installed months offline. Keep calendar updates independent of app releases.
- Preserve the viewed date at reset and offer a notification to view the new day. Fall back to the latest available unlocked entry when a date cannot be opened.
- Completion is personal and user-marked. Show “Stage not cleared” or “Run not completed” until checked. Keep completion history separate for each mode.
- Use the existing zoot-dispatcher.github.io domain. Standard and IS daily links use `#/daily/standard/YYYY-MM-DD` and `#/daily/is/YYYY-MM-DD`. Dispatch links use `#/dispatch/standard`, `#/dispatch/draft`, `#/dispatch/garrison` and `#/dispatch/is`.
- PNGs have one header with the icon, product name and domain at left. Place the small QR at right with a bold accent label beside it. Use “Daily Challenge” or “Daily IS Run” on dated shares. For Dispatch, pair “Standard Dispatch”, “Draft” or “IS Opening” with “generated on” in the same size and put the long date below. Separate the divider and run information. Omit footer, scan instructions and completion text from the header.

## Identity and navigation

Use ZOOT Squad Dispatcher everywhere, including the Windows executable. Preserve the existing portable data directory so updates keep saved preferences. Use the site typography, icon on the left, enlarged Arknights line, flat social card background and no tagline. Lead with Standard Dispatch. Use GIFs for interactive walkthroughs and PNGs for static examples.

Keep the main navigation in a single row with responsive spacing and type. Reserve scrollbar space so changing pages keeps the buttons stationary. Use equal-width secondary buttons across the entire row. Dispatch order is Standard, Draft, IS Starter, Garrison. Use IS Starter in the Daily Challenge and History submenus too. Maintain usable action targets on compact cards. Put version, operator count, data date and data source at bottom right. On phones, use one full-width row for all four values and put the status message beneath it.

## Interaction and setup

- Preserve session state across navigation and the existing Draft abandonment flow. Use “Clear draft”. Confirm clearing an active Chain Mode session. Preserve the existing invalidation rules when settings change.
- Keep contextual errors and loading indicators near the operation. Use dismissible persistent notifications for general failures. Reserve full-page loading for initialization. Keep notifications selective.
- Use the same mode icons across Dispatch, Daily Challenge and History. Standard uses a die, Draft uses stacked cards, Garrison uses the outlined castle and IS Opening uses the supplied emblem. Keep one row of buttons with icons above labels through 620px and beside labels on wider screens. Keep History counts beside their labels.
- In Operators, use a funnel for Global Filter and a user with a check mark for Curate. Follow the mode tab layout with equal-width buttons at all widths.
- In Global Filter, show the eligible pool count against the selected region’s total beside a compact Reset filters button. Include account filters and Curate exclusions in the eligible count. Reset preserves individual exclusions.
- Show compact release bounds side by side from 640px and stack them below that width. Each preview reserves seven equal portrait slots capped at 42px, even for events with fewer operators.
- Give Acquisition and Collaboration Source separate fieldsets with legends matching Release. Stack them below 640px. Start groups collapsed with live selection counts and independent group checkboxes. Indent child options without additional borders.
- Global Filter (5F.25, Option B) pairs Elite and Level for each progression bound. Stack the account checkboxes below the fields at every width using Release styling. Label the display option "Show synced progression on cards". Omit the explanatory notes under Account, Race and Factions.
- Keep labeled class cards, enabled counts and compact subclass cards in Global Filter. Follow the slot editor interaction. Open an enabled class to inspect it, click again to deactivate it, and restore partial selections when reactivated during the session. Clicking outside closes the panel. Keep separate All and None controls for each level.
- Dim inactive cards. Use neutral theme colors for enabled classes and the theme accent with a uniform border for the expanded class. Match subclass hover feedback, including on inactive classes. Use Stronghold control, border and muted text colors in Stronghold.
- Keep Male, Female and Others in a single row of independent Gender checkboxes at every width. Omit the separate All and None buttons.
- Race uses searchable, initially collapsed Common, Rare and One-off groups with enabled counts and mixed-state checkboxes. Search expands matching groups, hides group toggles for bulk selection and restores the previous expansion state when cleared. All and None apply to the whole regional race list.
- Factions lists standalone factions alongside parent factions by descending regional operator count (always Any affiliation totals, alphabetical ties), with equal icon and label sizes. Only parents expand, with mixed selections. Indent teams beneath their parent with a branching guide. From 640px, use two independent columns so expanding one group leaves the other column in place. Show active/total operators beside each faction and team name using the eligible pool and regional totals. Main faction counts only the most specific primary faction. Any affiliation counts each explicit affiliation, including hidden ones, once per operator. Unchecked rows show zero active even if another affiliation keeps the operator eligible. Search opens matching groups and restores previous expansion when cleared. Keep both match modes and global All and None.
- In Curate, keep search and the eligible, displayed and Global Filter counts visible. From 640px show the view controls directly and place the destructive Reset exclusion button left of the main sort arrow. Below 640px place it beside View options.
- Make every group individually collapsible, including All operators. Show eligible and total counts just before the activate, deactivate and sort buttons. At 420px and below place all counts under the labels. Eye buttons affect only matching operators in their group, even when collapsed. Reset clears individual exclusions across the pool.
- Use compact Curate headers without an outer group border. Leave 5px extra after expanded groups. Keep the operator card styling. Curate uses square cards at least 100px wide, sharing available space equally with 5px gaps. Preserve the existing action sizes. Use standard class icons, faction and account icons, and colored rarity stars. Label the faction grouping Faction. Gender uses Male, Female and Others in Global Filter order.
- On all Curate-style square cards with synced progression (5F.26, Option B), show a 14px elite icon and an 11px level number, or just the unowned icon. Center the number vertically with the icon, omitting the 1px downward offset used on portrait cards. Use a dark background at 60% opacity and keep the badge at the lower left above the rarity stripe. Preserve progression visibility settings and omit personal data from shared images.
- Full-size portrait cards (5F.27, Option B) retain the class icon and name at the top, the rarity stripe along the bottom, and existing action placements. When synced progression is visible, keep the elite icon and level or the full "Not Owned" label at the lower left. Align the progression badge with the price above the rarity stripe and use the same badge size outside Draft. When the full "Not Owned" label shares a portrait card with a modified price of 100,000 or more, use 11px price text, a 1px arrow gap and 3px horizontal padding.
- Draft costs (5F.28, popup B and placement C) sit at the lower right. Show a down arrow for cheaper prices, an up arrow for more expensive prices and no arrow for unchanged prices. Size the badge to its contents, with a little extra padding for standard prices. Keep the exact value legible through 1,000,000. For interaction behavior (Option A), show the price as plain text when no interaction rule applies to the operator. Otherwise, open the breakdown from the price without triggering card actions, even when the price is unchanged.
- Price and progression backgrounds use 60% opacity. Align both badges directly above the rarity stripe at 20px high on portrait cards and 16px on compact cards. Anchor portrait progression to the left edge with 3px before the icon across modes.
- Active Draft (5F.29) uses compact cards through 960px. Other modes retain the 760px breakpoint. On compact occupied Overflow cards, align the label flush right above the rarity stripe with 8px text, normal tracking and 3px padding to leave room for synced progression.
- Draft Hold upkeep (5F.29, Option B) sits 2px above the price, flush with the right edge. Keep the yellow hourglass and amount on one line. Match the price badge height and opacity, round both left corners by 5px and retain the cost, neutral and rebate colors.
- Curate outfit picker (5F.23, Option B) uses matching responsive grids for Default Art and Outfits. Keep Close and Random Outfit visible while the choices scroll. Automatically scroll overflowing names at 24 pixels per second with pauses at both ends. Wrap names when reduced motion is enabled.
- Settings (5F.24, Option D) groups related rows under icon headings. Keep descriptions brief, with the Account notice in an information popup beside the heading. Place login actions beside their fields. Show the disabled login form in local development when the account service is unavailable.
- Use the sliders icon for the setup button across all four Dispatch modes. Each opens a dialog with Apply and Cancel.
- Standard uses aligned margins, borderless Preset and Squad Size fields and a single mobile row of preset actions. Squad Composition has Simple and Advanced radio options. Advanced groups Rarity Limits, Combined Rarity Limits and Class Limits. Give Chain Mode a separate explanation and a boxed Chain history dropdown that starts collapsed. Omit the redundant Squad Filters dropdown.
- Draft follows the same setup style. Show pull probabilities in a table, including preset-specific odds. Show enabled rules and action costs in a separate Additional Features section when the selected preset uses them.
- IS Opening places the Hope icon beside Starting Hope, followed by Upscale 0 Hope options and its explanation. Show Hope Left with its icon at the bottom right of the cards.
- Garrison keeps participating operators outside setup. Align checkbox descriptions consistently.

## Responsive editors

Use consistent dialogs for Standard slot editing, Garrison operator selection and IS Opening selection. Keep 42px Garrison preview thumbnails and adjust spacing to fit more columns. Use the same Add Event dialog across viewport widths.

On mobile, edit the Garrison stage squad in a full-screen dialog with a stage heading and close control. Scroll only the squad. Keep Clear, Random, Cancel and Confirm pinned in one labelled row. Preserve 100px cards in two columns at 320px and three at 390px. Keep desktop editing inline.

During Garrison-linked Standard and Draft attempts, pin the stage name, readiness, Discard and Confirm & Return to the bottom. Keep the navigation confirmation and omit the persistent warning.

Resolve Garrison conflicts in a full-screen dialog at every width. By Operator opens first. Each dropdown offers Remove from all stages first, followed by the operator’s original stages. Keep resolved rows editable and allow restoring individual assignments. By Stage shares these pending changes and retains portrait removal, Remove All for conflicts and Clear for the whole stage. Pin Cancel and Apply Changes at the bottom. Confirm before applying unresolved conflicts and keep Allow duplicates enabled in that case.

Show completed Draft History as individually expandable rounds, initially collapsed, with Expand All and Collapse All. Use neutral charcoal (#171717) for expanded rows at every width. Keep 42px portraits, highlighted selections and held operators. Stack offers and rerolls on narrow screens and show counts beside the result on wider screens.

Fit up to four history entries per row, sharing the available width evenly. Use six columns and two rows for saved Standard and Draft squads at every width. Fill each column from top to bottom, retaining empty boxes for unused slots. Scale portraits down from 40px as needed. Keep IS Opening separate.

## Monthly download format

The client reads `index.json` from the main branch of AK-RANDOM/zoot-challenges. Version 1 lists months with positive integer revisions. Each `months/YYYY-MM.json` includes the matching month and revision, ordered `standard` and `is` arrays covering each date, and an optional `artwork` map from filenames to PNG or WebP data URLs. Include any images missing from the bundled app. The schema and checks are in [challengeDownloads.ts](../src/renderer/src/challengeDownloads.ts). Downloads are validated before an IndexedDB transaction replaces the installed months.

For local review, use `npm run dev:web`. Add `?preview` before the hash on loopback to inspect future content in development. Ordinary links keep the EN reset gate.
