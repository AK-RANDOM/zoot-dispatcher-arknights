# Module-type artwork

Game-exported Arknights module glyphs from the `cn` branch of
https://github.com/ArknightsAssets/ArknightsAssets2/tree/cn/assets/dyn/arts/ui/uniequiptype
are bundled for account-derived card loadouts. Arknights game artwork remains the
property of its respective rights holders; these images are not covered by the
application's source-code license.

`catalog.json` maps account module IDs to their game `typeIcon`. RGB tints were
sampled from the corresponding `uniequipdirection` badges, preserving gray types.
Regenerate using `scripts/extract-card-module-colors.py` and
`scripts/build-card-module-catalog.mts` with local game-table/badge inputs.

Selected skill artwork uses the same asset library's `arts/skills` directory.
Unavailable skill images are hidden rather than replaced with sample loadouts.
