# csync roots and the iOS chapter: design

Follow-up to `2026-12-15-announce-and-kiteworks-chapters-design.md`. Same intent: what the sky
shows must match the story it tells, and every chapter sits at its true date.

## 3. csync becomes Desktop (branch `feat/csync-roots`)

**Why.** The Desktop constellation lights up on 2010-01-17 (cryptomilk's csync work in the
`client` repo), 13 months before "The desktop client is born" (2011-02-17, Mirall starts,
`ROOTS_BIRTH`). Its label already reads "Desktop" from May 2010. Hiding the stars would erase
real history; renaming the chapter alone leaves an unexplained constellation.

**Approaches considered.**

- Show the early constellation as **csync**, renamed to Desktop at its chapter. Picked: honest
  history, the early stars become part of the story.
- Hold all csync-era stars until the chapter. Not picked: erases real work, leaves an empty sky
  on the announcement.
- Reword the chapter only. Not picked: a constellation called Desktop shining a year early stays odd.

**Design.**

- `Project` (src/types.ts) gains optional `formerly?: { name: string; until: number }`.
  Pipeline sets it on Desktop: `{ name: 'csync', until: dayOf(ROOTS_BIRTH) }`.
- The constellation label (`placeLabels` in src/main.ts) shows `formerly.name` while
  `state.day < formerly.until`, `name` after, with a short crossfade when it switches (also when
  scrubbing back). Reduced motion: switch without the fade.
- Desktop chapter subtitle: "Built on csync: sync arrives on Linux, macOS and Windows."
- Everything else (stories, share cards, tooltips, search) keeps saying Desktop: that is where
  the star lives today.
- Non-goals: other constellations, the craft data bug (separate decision).

## 4. iOS arrives in October 2012, sharing a chapter with Docs (branch `fix/ios-chapter-date`)

**Why.** The iOS chapter is dated 2014-11-21, the first commit of `ios-legacy`. But issue #1
(2012-10-29, "Why is iOS client converting my image format when uploading?") shows people were
already using the app, and #5 asks for its source: the code only came to GitHub in 2014.
97 stars shine in iOS before its chapter. The true date is 2012-10-29, three days after "Documentation
finds a home" (2012-10-26); the 60-day spacing rule would drop iOS.

**Approaches considered.**

- Chapters in the **same calendar month** share one chapter. Picked: every chapter keeps its true
  date (chapters show month + year), nothing is dropped, one general rule.
- Play the later chapter 60 days late. Rejected: the timeline would lie.
- Keep 2014 and retitle it "the iOS app opens up". Not picked: loses the arrival itself.
- Exempt the pair from the spacing rule. Rejected: no exceptions.

**Design.**

- Pipeline: `const IOS_BIRTH = '2012-10-29'` with a comment (first `ios-legacy` issue; the app
  shipped before its source was public), set as `firstDayOfRepo('ios-legacy')` like `ROOTS_BIRTH`
  for `client`. This also moves the iOS label's `since`.
- Merge rule, applied after sorting and before the 60-day filter: a `kind: 'project'` beat in
  the same UTC month as the previous `kind: 'project'` beat is folded into it. Folded chapter:
  `day` = the earlier day, `project` = the earlier project, `also: number[]` = the other
  project(s), `title` = `${a.title}, and ${b.title}`, `sub` = `${a.sub} ${b.sub}`. Resulting copy:
  "Documentation finds a home, and ownCloud arrives on iOS" /
  "Knowledge, written down for everyone who comes next. iPhone and iPad join the sky."
  The 60-day rule then runs as today; other pairs (e.g. announcement in January, Server in
  March) are unchanged.
- `Beat` gains optional `also?: number[]`.
- Playback: the camera frames all the chapter's constellations (centre between them, zoom out
  enough to fit them with their radii), and all of them flare and release. The sky's flare and
  release currently take one project (`uBoostProject`, `uReleaseProject`, `boost.project`), so
  they must take a set (e.g. a second uniform or a bitmask); single-project chapters behave as today.
- Timeline marker colour: the first project's colour (builder may do a two-colour marker if it's cheap).
- Sound: `chapterStart` with the first project.

## Shared constraints

Same as the first spec: patch only what changes in `public/data/sky.json` (no full refresh),
`pnpm check`, `pnpm test`, `CI=1 pnpm test:e2e` pass, Conventional Commits, `git commit -s`,
GPG-signed, no AI attribution. Each branch starts from `main`; `src/main.ts` beat code also
changes on `fix/announce-chapter` and `fix/kiteworks-whole-sky`, so expect small conflicts at merge.
