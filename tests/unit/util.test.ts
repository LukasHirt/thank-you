import { describe, expect, it } from 'vite-plus/test'
import {
  chapterFrame,
  chapterProjects,
  countUpTo,
  dateOf,
  dayOf,
  esc,
  fmt,
  labelName,
  longDate,
  lowerBound,
  monthYear,
  plural,
  shardOf
} from '../../src/util.ts'
import type { Project } from '../../src/types.ts'

describe('esc', () => {
  it('escapes HTML special characters', () => {
    expect(esc(`<a href="x">Tom & Jerry's</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;'
    )
  })
  it('treats null and undefined as empty', () => {
    expect(esc(null)).toBe('')
    expect(esc(undefined)).toBe('')
    expect(esc(42)).toBe('42')
  })
})

describe('numbers and words', () => {
  it('formats thousands', () => expect(fmt(12345)).toBe('12,345'))
  it('pluralises', () => {
    expect(plural(1, 'year')).toBe('1 year')
    expect(plural(3, 'year')).toBe('3 years')
    expect(plural(2, 'more repository', 'more repositories')).toBe('2 more repositories')
  })
})

describe('story days', () => {
  it('maps days to dates and back', () => {
    expect(dateOf(0).toISOString().slice(0, 10)).toBe('2010-01-01')
    expect(dayOf('2010-01-17')).toBe(16)
    expect(dayOf(dateOf(4321).toISOString())).toBe(4321)
  })
  it('formats dates in English, in UTC', () => {
    expect(monthYear(dayOf('2013-03-14'))).toBe('March 2013')
    expect(longDate('2019-02-22')).toBe('February 22, 2019')
  })
})

describe('sorted array search', () => {
  const births = [0, 5, 5, 9, 20]
  it('lowerBound finds the first element >= value', () => {
    expect(lowerBound(births, -1)).toBe(0)
    expect(lowerBound(births, 5)).toBe(1)
    expect(lowerBound(births, 6)).toBe(3)
    expect(lowerBound(births, 21)).toBe(5)
  })
  it('countUpTo counts elements <= value', () => {
    expect(countUpTo(births, -1)).toBe(0)
    expect(countUpTo(births, 5)).toBe(3)
    expect(countUpTo(births, 20)).toBe(5)
  })
})

describe('shardOf', () => {
  it('matches the shard file names written by the pipeline', () => {
    expect(shardOf('LukasHirt')).toBe('l')
    expect(shardOf('0xdeadbeef')).toBe('0')
    expect(shardOf('-dash')).toBe('_')
  })
})

describe('labelName', () => {
  const base: Project = {
    id: 'desktop',
    name: 'Desktop',
    color: '#fff',
    center: [0, 0],
    radius: 0.1,
    since: 20
  }
  const desktop: Project = { ...base, formerly: { name: 'csync', until: 412 } }
  it('shows the former name before the rename, the name from that day on', () => {
    expect(labelName(desktop, 411)).toBe('csync')
    expect(labelName(desktop, 412)).toBe('Desktop')
    expect(labelName(desktop, 5000)).toBe('Desktop')
  })
  it('is the name for a project that was never renamed', () => {
    expect(labelName(base, 0)).toBe('Desktop')
  })
})

describe('chapter framing', () => {
  const projects = [
    { center: [0, 0] as [number, number], radius: 0.62 },
    { center: [0.2744, 0.8412] as [number, number], radius: 0.3273 },
    { center: [0.2744, -0.8412] as [number, number], radius: 0.2851 },
    { center: [1, 1] as [number, number], radius: 0.1 }
  ]

  it('lists the chapter projects that exist, the main one first', () => {
    expect(chapterProjects({ project: 2 }, 4)).toEqual([2])
    expect(chapterProjects({ project: 2, also: [1] }, 4)).toEqual([2, 1])
    expect(chapterProjects({ project: -1 }, 4)).toEqual([])
    expect(chapterProjects({ project: -2, also: [9, 3] }, 4)).toEqual([3])
  })

  it('frames one constellation exactly as before', () => {
    const fit = () => 99
    expect(chapterFrame(projects, [0], fit)).toEqual({ x: 0, y: 0, dist: 0.62 * 4.6 })
    expect(chapterFrame(projects, [3], fit)).toEqual({ x: 1, y: 1, dist: 1.05 })
  })

  it('frames several constellations around their middle, with room for their rings', () => {
    const asked: number[][] = []
    const f = chapterFrame(projects, [2, 1], (hw, hh) => (asked.push([hw, hh]), 4))
    expect(f.x).toBeCloseTo(0.2744)
    expect(f.y).toBeCloseTo((0.8412 + 0.3273 - 0.8412 - 0.2851) / 2)
    // the screen decides the distance, for the box around both edges plus ring room
    expect(f.dist).toBe(4)
    expect(asked[0][1]).toBeCloseTo(((0.8412 + 0.3273 - (-0.8412 - 0.2851)) / 2) * 1.35)
  })

  it('may zoom out past the whole-sky view when the screen needs it', () => {
    expect(chapterFrame(projects, [2, 1], () => 9).dist).toBe(9)
  })
})
