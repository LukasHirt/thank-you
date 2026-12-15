# Announce and Kiteworks chapters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the "ownCloud is announced" chapter concrete and point at the real first star, and make the "ownCloud joins Kiteworks" chapter about the whole sky instead of Infinite Scale.

**Architecture:** Chapters ("beats") are built in `pipeline/06-build.ts` (~line 362-391), published in `public/data/sky.json` (`milestones`), and played by `startBeat`/`endBeat` in `src/main.ts` (~line 281-350). Task 1 and Task 2 are independent and run on separate branches/worktrees off `main`.

**Tech Stack:** TypeScript (strict), Vite+, three.js, Playwright, Node 26, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-15-announce-and-kiteworks-chapters-design.md`

## Global Constraints

- No individual is named or singled out as a founder in chapter text.
- `public/data/sky.json` is patched in place, only the one milestone entry each task owns: `node -e` reads it, edits the entry, writes `JSON.stringify(sky)` (no indentation, same as `apply-optout.ts`). Do NOT run `pnpm data:build` (`raw/` is not in the worktree and a refresh changes everything).
- Run e2e with `CI=1 pnpm test:e2e` (no reuse of a server on port 4173 that may belong to the other worktree; if the port is busy, wait and retry).
- `pnpm check`, `pnpm test`, `CI=1 pnpm test:e2e` all pass before the final commit.
- Commits: Conventional Commits, `git commit -s` (DCO), GPG-signed, no AI attribution trailer.

## Review Focus

- Reduced motion (`reduced` in main.ts): the new camera paths must use `{ instant: reduced }` and skip release effects like the existing kinds. Covered by running e2e on the phone project too (config already does).
- A beat with `project: -1` must not dereference `data.projects[-1]` (`proj.center`, `proj.color`) anywhere in `startBeat`/`endBeat`, the timeline, or sound. Covered by the `watch(page)` no-page-errors assertion in each new e2e test.
- Jumping to the announce chapter must not open a person (no `sky.select`, `#chip` stays hidden). Covered in Task 1's test.
- Timeline marker for both chapters still renders and is clickable. Covered by the existing marker-count test and the new jump tests.

---

### Task 1: Announce chapter (branch `fix/announce-chapter`)

**Files:**

- Modify: `pipeline/06-build.ts` (announce beat, ~line 376-382)
- Modify: `src/main.ts` (`startBeat`, `endBeat`)
- Modify: `public/data/sky.json` (the `kind: 'announce'` milestone only)
- Test: `tests/e2e/sky.spec.ts`
- Add: the spec + this plan under `docs/superpowers/`

**Interfaces:**

- Produces: announce beat `{ day: dayOf('2010-01-17'), kind: 'announce', title: 'ownCloud is announced', sub: 'At Camp KDE in San Diego, a first point of light.', project: -1, star: <index of the earliest-born star> }`.

- [ ] **Step 1: Write the failing e2e test** `the announcement points at the first star, not a person`:
  - From `sky.json`: `const a = sky.milestones.find((m) => m.kind === 'announce')`; expect `a.sub` toBe `'At Camp KDE in San Diego, a first point of light.'`, `a.project` toBe `-1`, `a.star` toBe the index of the minimum of `sky.stars.birth`.
  - In the page (with `watch(page)`): Explore the sky, click `Jump to chapter: ownCloud is announced`, expect `#beat .beat-sub` toHaveText the sub, expect `#chip` toBeHidden, `problems` toEqual `[]`.
- [ ] **Step 2: Run** `CI=1 pnpm test:e2e -g "first star"`. Expected: FAIL on `a.sub`.
- [ ] **Step 3: Pipeline.** In `06-build.ts`, set the announce beat's `sub`, `project: -1`, and `star` = index in `list` of the smallest `x.birth` (`list` is already sorted by birth if `list[0]` is the earliest; verify, otherwise compute the argmin).
- [ ] **Step 4: Data.** Patch the announce milestone in `public/data/sky.json` to the same values (star = argmin of `sky.stars.birth`; today that is the star born on day 16).
- [ ] **Step 5: Site.** In `startBeat`, split `'announce'` out of the `'project' || 'announce'` branch: treat it like `'count'` (fly to `starWorld(b.star ?? 0)` at 0.75, shockwave on the star) but never `sky.select`. In `endBeat`, implode on the star like `'count'`. Color falls back to white through the existing `proj?.color || '#ffffff'`.
- [ ] **Step 6: Run** `pnpm check && pnpm test && CI=1 pnpm test:e2e`. Expected: all PASS.
- [ ] **Step 7: Look at it.** `pnpm dev`, play from the start: the camera goes to a lit star, the text reads the new subtitle, no person card.
- [ ] **Step 8: Commit** `fix: ground the announcement chapter at Camp KDE and its first star`.

### Task 2: Kiteworks chapter (branch `fix/kiteworks-whole-sky`)

**Files:**

- Modify: `src/types.ts` (`BeatKind` gains `'sky'`)
- Modify: `pipeline/06-build.ts` (Kiteworks beat, ~line 383-389)
- Modify: `src/main.ts` (`startBeat`, `endBeat`)
- Modify: `public/data/sky.json` (the Kiteworks milestone only)
- Test: `tests/e2e/sky.spec.ts`
- Add: the spec + this plan under `docs/superpowers/`

**Interfaces:**

- Produces: `BeatKind = 'announce' | 'project' | 'count' | 'peak' | 'sky' | 'you' | 'finale'`; Kiteworks beat `{ day: dayOf('2023-11-14'), kind: 'sky', title: 'ownCloud joins Kiteworks', sub: 'A new home, and the sky keeps growing.', project: -1 }`.

- [ ] **Step 1: Write the failing e2e test** `Kiteworks belongs to the whole sky`:
  - From `sky.json`: find milestone with title `'ownCloud joins Kiteworks'`; expect `kind` toBe `'sky'`, `project` toBe `-1`.
  - In the page (with `watch(page)`): Explore the sky, click `Jump to chapter: ownCloud joins Kiteworks`, expect `#beat .beat-title` toHaveText the title, `problems` toEqual `[]`.
- [ ] **Step 2: Run** `CI=1 pnpm test:e2e -g "whole sky"`. Expected: FAIL on `kind`.
- [ ] **Step 3: Types + pipeline.** Add `'sky'` to `BeatKind`; set the Kiteworks beat to `kind: 'sky', project: -1`.
- [ ] **Step 4: Data.** Patch the Kiteworks milestone in `public/data/sky.json` the same way.
- [ ] **Step 5: Site.** In `startBeat`, handle `'sky'` like the `'peak'` branch minus the cascade (fly to `0, 0` at `sky.baseZ * 1.02`, `flareProject(-2, 1)`, plus a wide white shockwave at the centre, e.g. `sky.shockwave(0, 0, '#dfe8ff', 3.2)`). In `endBeat`, handle `'sky'` like `'peak'` (`release(-2, 1.9)`, implode `3.2`, `chapterRelease`). Extract a shared helper only if it stays shorter than the duplication.
- [ ] **Step 6: Run** `pnpm check && pnpm test && CI=1 pnpm test:e2e`. Expected: all PASS.
- [ ] **Step 7: Look at it.** `pnpm dev`, jump to the Kiteworks chapter: the whole sky brightens, white chapter colour, no fly to the Infinite Scale constellation.
- [ ] **Step 8: Commit** `fix: make the Kiteworks chapter about the whole sky`.
