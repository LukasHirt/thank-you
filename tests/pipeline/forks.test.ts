import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vite-plus/test'
import { NOT_UPSTREAM, UPSTREAM_REFSPECS } from '../../pipeline/rules.ts'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'thank-you-forks-'))
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }))

const env = {
  ...process.env,
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.invalid',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.invalid',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1'
}
const git = (dir: string, ...args: string[]) =>
  execFileSync('git', ['-C', dir, ...args], { env, encoding: 'utf8' }).trim()
const commit = (dir: string, msg: string) => {
  git(dir, 'commit', '--quiet', '--allow-empty', '-m', msg)
  return git(dir, 'rev-parse', 'HEAD')
}

describe('fork exclusion', () => {
  // Upstream: main has "base"; an old release lives only on a tag, its branch deleted.
  const upstream = path.join(tmp, 'upstream')
  fs.mkdirSync(upstream)
  git(upstream, 'init', '--quiet', '-b', 'main')
  commit(upstream, 'base')
  git(upstream, 'checkout', '--quiet', '-b', 'old-release')
  commit(upstream, 'tag-only')
  git(upstream, 'tag', 'archive/v1')
  git(upstream, 'checkout', '--quiet', 'main')
  git(upstream, 'branch', '--quiet', '-D', 'old-release')

  // Fork: a mirror inherits every tag, then adds its own commit.
  const fork = path.join(tmp, 'fork.git')
  execFileSync('git', ['clone', '--quiet', '--mirror', upstream, fork], { env })
  const work = path.join(tmp, 'work')
  execFileSync('git', ['clone', '--quiet', fork, work], { env })
  commit(work, 'own')
  git(work, 'push', '--quiet', 'origin', 'main')

  const ownWork = (exclude: string[]) =>
    git(fork, 'log', '--branches', '--tags', ...exclude, '--no-merges', '--format=%s').split('\n')

  it('counts upstream tag-only history when only upstream branches are excluded', () => {
    git(fork, 'fetch', '--quiet', '--no-tags', upstream, '+refs/heads/*:refs/legacy/*')
    expect(ownWork(['--not', '--glob=refs/legacy/*']).sort()).toEqual(['own', 'tag-only'])
  })

  it('leaves out everything reachable from upstream branches and tags', () => {
    git(fork, 'fetch', '--quiet', '--no-tags', upstream, ...UPSTREAM_REFSPECS)
    expect(git(fork, 'for-each-ref', '--format=%(refname)', 'refs/upstream-tags')).toBe(
      'refs/upstream-tags/archive/v1'
    )
    expect(ownWork(NOT_UPSTREAM)).toEqual(['own'])
  })
})
