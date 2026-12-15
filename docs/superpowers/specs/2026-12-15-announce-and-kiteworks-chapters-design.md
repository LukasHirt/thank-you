# Announce and Kiteworks chapters: design

Two small, independent fixes to the story chapters ("beats") built in
`pipeline/06-build.ts` and played in `src/main.ts`.

## 1. "ownCloud is announced": make it specific and true

**Why.** The subtitle "Somewhere, a first point of light." is vague and empty. It also hides a
mismatch: the camera flies to the Server constellation (`project: 0`), which is empty on
2010-01-17, while the actual first star that day is in Desktop (csync history clamped to
`OC_START`). The Server chapter itself is dropped by the 60-day spacing rule.

**Approaches considered.**

- (a) Name the place: Camp KDE, San Diego, where ownCloud was announced. Picked for the text.
- (b) Reuse the lost Server subtitle (the idea). Not picked: says nothing about the moment.
- (c) Point the camera at the real first star. Picked for the visuals.
- Naming a person: ruled out, chapters deliberately single out no founder.

**Design.**

- Subtitle: "At Camp KDE in San Diego, a first point of light." (exact wording: builder may polish,
  keep it short, keep "first point of light").
- The announce beat carries `star` = index of the earliest-born star and `project: -1` (white,
  the whole sky, not one constellation).
- `startBeat`/`endBeat`: `announce` behaves like `count`/`you` for the camera (fly to the star,
  shockwave on the star, implode on release), but does **not** select the star or show a person.
- Goals: text is concrete; what you see matches the words. Non-goals: reviving the Server
  chapter, changing the spacing rule. Anti-goal: crediting any individual.

## 2. "ownCloud joins Kiteworks": the whole sky, not Infinite Scale

**Why.** The company was acquired, not one product. Today the beat is `kind: 'project',
project: 1`, so the camera flies to and flares only the Infinite Scale constellation, in its teal.

**Approaches considered.**

- New beat kind `'sky'` with `project: -1`, reusing the whole-sky framing of the "brightest
  year" chapter (fly to the full sky, `flareProject(-2)`, wide shockwave, wide implode on
  release) without the per-year cascade. Picked.
- Reuse `kind: 'peak'` without a `year`. Not picked: overloads a kind with a specific meaning.
- Keep `'project'` and special-case `project: -1`. Not picked: `'project'` code assumes a
  constellation exists (`proj.center`).

**Design.**

- `BeatKind` gains `'sky'`; the Kiteworks beat becomes `{ kind: 'sky', project: -1 }`, colour
  white via the existing `proj?.color || '#ffffff'` fallback.
- `startBeat`/`endBeat` handle `'sky'` like `'peak'` minus the cascade.

## Shared constraints

- `public/data/sky.json` is generated (one minified line). Each fix patches only its milestone
  entry in place (parse, edit, re-stringify), rather than a full data refresh, so the diff stays
  focused. The two branches will conflict on that line; resolve by re-applying the second patch.
- `pnpm check`, `pnpm test`, `pnpm test:e2e` must pass. Check visually in `pnpm dev`.
- Left to the builder: exact subtitle polish, CSS for the new kind if anything needs it, tests.
