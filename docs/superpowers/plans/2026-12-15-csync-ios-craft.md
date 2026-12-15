# csync roots, iOS chapter date, craft fork history Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement your task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Three independent fixes so the sky only shows what really happened, when it happened.

**Architecture:** Chapters are built in `pipeline/06-build.ts` (~line 350-420) and published in `public/data/sky.json`; the site plays them in `src/main.ts` (`startBeat`/`endBeat` ~281-350, labels `placeLabels` ~170-205) with the WebGL sky in `src/sky.ts`. Commits are collected per repo in `pipeline/03-commits.ts`. Each task is its own branch off `main` in its own worktree.

**Tech Stack:** TypeScript (strict), Vite+ (Vitest, Oxlint, Oxfmt), three.js, Playwright, Node 26, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-15-csync-roots-and-ios-chapter-design.md` (Tasks 3, 4). Task 5 (craft) is specified in this plan.

## Global Constraints

- Tasks 3 and 4: patch only what changes in `public/data/sky.json` (parse, edit, `JSON.stringify` with no indentation, no trailing newline, as `apply-optout.ts`). Do NOT run `pnpm data:build`.
- Task 5 is the only task allowed to touch `raw/` or regenerate data.
- Run e2e with `CI=1 pnpm test:e2e`. Port 4173 may be busy from another worktree: wait ~1 min and retry, never change the port.
- `pnpm check`, `pnpm test`, `CI=1 pnpm test:e2e` all pass before committing. Run `pnpm fmt` on docs you add.
- Commits: Conventional Commits, `git commit -s`, GPG-signed (never `--no-gpg-sign`), no AI attribution trailer. Do not push.
- No chapter text names an individual.

## Review Focus

- Scrubbing backwards across a rename/merge date must restore the earlier state (label back to "csync").
- Reduced motion: new transitions use `{ instant: reduced }` / no fade, like existing code.
- `project: -1` or a missing `also` must never index `data.projects` unguarded.
- Single-project chapters must look exactly as before after the multi-flare change.
- Opt-out (`pipeline/apply-optout.ts`, `applyOptout` in rules.ts) must keep working on the new data shapes.

---

### Task 3: csync becomes Desktop (branch `feat/csync-roots`)

**Files:** `src/types.ts`, `pipeline/06-build.ts`, `src/main.ts`, `src/style.css` (if the fade needs it), `public/data/sky.json`, `tests/e2e/sky.spec.ts`, spec + this plan under `docs/superpowers/`.

**Interfaces:** Produces `Project.formerly?: { name: string; until: number }`; Desktop gets `{ name: 'csync', until: dayOf(ROOTS_BIRTH) }` (= day of 2011-02-17).

- [ ] Step 1: tests, run them, see them fail:
  - Unit (`tests/unit/`): pure helper `labelName(p: Project, day: number): string` from `src/util.ts` returns `'csync'` for day `until - 1`, `'Desktop'` for `until` and later, and `p.name` for a project without `formerly`.
  - E2E `the Desktop constellation starts out as csync`: data assertions (`projects` entry with id `desktop` has `formerly` `{ name: 'csync', until: <day of 2011-02-17> }`; the milestone titled `The desktop client is born` has sub `Built on csync: sync arrives on Linux, macOS and Windows.`), then jump to that chapter via its timeline marker and assert no page errors (`watch(page)`).
- [ ] Step 2: types + pipeline (`formerly` on Desktop, new subtitle) + patch sky.json (projects[desktop].formerly, that milestone's sub).
- [ ] Step 3: `labelName` in `src/util.ts`; `placeLabels` sets the label text from it each frame, crossfading (brief opacity dip) when the text changes; no fade under reduced motion.
- [ ] Step 4: full verification, commit `feat: show the Desktop constellation as csync until the desktop client is born`.

### Task 4: iOS in October 2012, sharing a chapter with Docs (branch `fix/ios-chapter-date`)

**Files:** `src/types.ts`, `pipeline/06-build.ts`, `src/main.ts`, `src/sky.ts`, `src/timeline.ts` (only if needed), `public/data/sky.json`, tests (`tests/e2e/sky.spec.ts`; unit tests for any pure helper), spec + this plan under `docs/superpowers/`.

**Interfaces:** Produces `Beat.also?: number[]`. Pure helper `mergeSameMonth(beats: Beat[]): Beat[]` (export from `pipeline/rules.ts` so it is unit-tested in `tests/pipeline/rules.test.ts`; it takes sorted beats and folds a `kind: 'project'` beat into the previous kept `kind: 'project'` beat when both fall in the same UTC month of `day0` + day; folded: earlier `day` and `project`, `also` = other projects, `title` = `${a.title}, and ${b.title}`, `sub` = `${a.sub} ${b.sub}`). Day→date: `day0` is 2010-01-01 (`DAY0` in the pipeline).

- [ ] Step 1: unit tests for `mergeSameMonth`: (a) Docs 2012-10-26 + iOS 2012-10-29 → one beat with title `Documentation finds a home, and ownCloud arrives on iOS`, sub `Knowledge, written down for everyone who comes next. iPhone and iPad join the sky.`, `also: [iosIdx]`; (b) project beats in different months are untouched (Jan + Mar); (c) a `count` or `peak` beat in the same month is never merged. E2E test: the milestone with that title exists, `also` contains the iOS index, no milestone has title `ownCloud arrives on iOS` alone; jumping to it shows the title with no page errors (`watch(page)`). Run, see them fail.
- [ ] Step 2: pipeline: `const IOS_BIRTH = '2012-10-29'` with the comment from the spec; `firstDayOfRepo.set('ios-legacy', IOS_BIRTH)`; call `mergeSameMonth` after `beats.sort` and before the 60-day filter. Patch sky.json: replace the Docs and iOS milestones with the merged one, and set the iOS project's `since` to what the pipeline would now compute (`projectSince`: earliest first day of its repos with ≥300 commits; `ios-legacy` qualifies, so `dayOf('2012-10-29')` unless an earlier qualifying repo exists — check the logic, don't guess).
- [ ] Step 3: sky: flare and release accept several projects (keep `flareProject(pi)` / `release(pi)` working for one; add the set form via a second uniform or a bitmask in the star shader). main.ts: for a beat with `also`, fly to a point and distance that fit all its constellations (centres ± radii), flare/shockwave/release all of them.
- [ ] Step 4: full verification, commit `fix: date the iOS chapter to the app's arrival in October 2012`.

### Task 5: forks no longer count upstream tags (branch `fix/fork-upstream-tags`)

**Root cause (verified):** `pipeline/03-commits.ts` fetches only upstream heads (`+refs/heads/*:refs/upstream/*`) but logs `--branches --tags`. `owncloud/craft` (fork of KDE/craft, created 2026-05-11) inherited KDE's tags (`archive/kde-4.x`, `enterprise/*`); 1,290 of its 1,296 counted commits (26 authors, from 2008) are reachable only from those tags. Any fork with upstream tags can be affected.

**Files:** `pipeline/03-commits.ts`, a small pure helper if useful (e.g. upstream fetch refspecs/exclusion globs in `pipeline/rules.ts` + test), then regenerated `public/data/**`, `pipeline/docker-pulls-history.json` only if the build touches it (it shouldn't), plus this plan under `docs/superpowers/`.

- [ ] Step 1: fetch upstream tags too, into their own namespace (e.g. `+refs/tags/*:refs/upstream-tags/*`, excluded with a second `--glob`), so a fork only counts commits not reachable from any upstream branch or tag. Unit-test whatever helper you extract.
- [ ] Step 2: symlink the main checkout's raw data into the worktree (`ln -s /Users/lukas.hirt/projects/thank-you/raw raw`; raw is git-ignored, never commit it). Before re-running, record current totals from `public/data/sky.json` (`totals`, star count, Desktop star count).
- [ ] Step 3: re-run the commit step for forks (if `03-commits.ts` can only do all repos, run it all; it is local git except upstream fetches), then `pnpm data:identities` and `pnpm data:build` (skip `data:clone`/`data:api`/`data:extras`: no new API data). Confirm `craft` drops to roughly the 6 post-fork commits; list every other fork whose count changed.
- [ ] Step 4: compare totals before/after and explain each difference. If differences appear that the fix can't explain (e.g. raw API data newer than the published data), stop and report instead of committing.
- [ ] Step 5: full verification, commit `fix: don't count upstream tags' history in forks` with the regenerated data. This branch will be rebased and its data regenerated after the other branches merge; say so in the commit body.
