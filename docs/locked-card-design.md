# Locked operator-card presentation

The operator-card design is fixed. Settings → Gameplay → Card actions →
Behavior selects Click text bar (default) or Hover text bar. Older saves
retain their reveal preference and ignore the retired design selector.

The bottom-up accent wipe takes 200 ms in each direction with a 25 ms hold.
Incoming artwork preloads during the closing wipe. Cards reveal together once
the batch is covered and the artwork is ready or the 300 ms deadline expires.
The first Draft offers wipe in over blank cards. Later offers replace the
previous cards without replaying unchanged roster slots.

Full-size cards use 1:2 portraits with overlapping label rows (24 px, Archivo
14 px). Minicards use square artwork and 18 px / 11 px label rows within
100 × 142 px. Drawers preserve labels, use 44 px buttons, and share one open tray.
The neutral seam follows idle opacity on full-size cards and stays opaque on minis.

Cards can display synced account loadouts or Standard's optional randomized
skills and modules. Old account snapshots omit unknown loadouts. Sync again to
populate available skills and equipment. Form-specific loadouts stay with
their forms. Invalid optional values do not invalidate level or elite data.
Skill icons are bundled with a remote fallback. Module glyphs are bundled.
An explicitly unequipped module uses the gray original square only if
the operator has modules; missing module data stays hidden.

Approved icon geometry: full-size module/skill 32 px; mini module/skill 24 px;
module padding 2 px; module X/Y 0/2; full skill X/Y 0/2; mini skill X/Y 2/2;
mastery X/Y 2/2 and module-level X/Y 3/3 relative to the former -4 px anchors.
Plain modules sit bottom left, skills bottom right, below the drawer throughout
animation. Saturation 207%, transparency 20% for the dark module backing;
border saturation 100%, transparency 20%, solid 1 px. Both boxes have square edges.

Draft offers, held operators, special cards, roster and finalized results use
minicards at every viewport. The roster uses six columns and two rows in
column order and reduces the column count on narrow screens.
