import type { Point } from '../types'
import { expect, mock, test } from 'claude-code/testing'
import type { CommandRunInput, On } from 'claude-code'

import { applyArgs, contextLevel, contextPercent, contextSize, duration, metersAcross, splitColumns, historySvg, meterSvg, modelTag, pace, pickLanguage, pointOf, resetClock, runs, savedHistory, savedReading, scopedLimits, setLanguage, axisLabels, nowText, paceBar, spanOf, sparkline, ticks, usedPerSlot, statusLine, tokens, withCompactWindow } from './register'

const HOUR = 3_600_000
const NOW = Date.parse('2026-11-08T12:00:00Z')
const at = (ms: number) => new Date(NOW + ms).toISOString()

const PANE = {
  plugin: 'usage-pace',
  component: 'Pane',
  requestId: 'usage-pace',
  props: {
    title: '使用量のペース',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('elapsed share and the pace projection', async () => {
  // 5-hour window, 2.5 h left: half elapsed; 30% used -> 60% at reset
  const half = pace({ kind: 'five_hour', percentUsed: 30, resetsAt: at(2.5 * HOUR) }, NOW)!
  expect(half.elapsed).toBe(50)
  expect(half.projected).toBe(60)
  expect(half.note).toBe(null)

  // 80% used at half time: 100% after another 0.625 h, 1.875 h = 113 min before the reset
  const fast = pace({ kind: 'five_hour', percentUsed: 80, resetsAt: at(2.5 * HOUR) }, NOW)!
  expect(fast.projected).toBe(160)
  expect(fast.note).toBe('リセット113m前に到達見込み')

  // weekly window counts in hours: 40% more takes 56 h of the 84 h left
  const week = pace({ kind: 'seven_day', percentUsed: 60, resetsAt: at(84 * HOUR) }, NOW)!
  expect(week.note).toBe('リセット28h前に到達見込み')

  expect(pace({ kind: 'five_hour', percentUsed: 100, resetsAt: at(HOUR) }, NOW)!.note).toBe('上限に到達')
  expect(pace({ kind: 'five_hour', percentUsed: 0, resetsAt: at(5 * HOUR) }, NOW)!.projected).toBe(null)
  expect(pace({ kind: 'spend_limit', percentUsed: 10 }, NOW)).toBe(null)
  expect(duration(26 * HOUR + 5 * 60_000)).toBe('1d 2h')
})

test('the status line', async () => {
  const short = pace({ kind: 'five_hour', percentUsed: 32, resetsAt: at(2 * HOUR + 55 * 60_000) }, NOW)!
  const week = pace({ kind: 'seven_day', percentUsed: 60, resetsAt: at(84 * HOUR) }, NOW)!
  expect(statusLine([short, week])).toBe('[S] 32% 2h55m e: 76.8% , [W] 60% 3d12h e: 120.0% (-28h)')
  expect(statusLine([])).toBe(undefined)
  expect(statusLine([short], 42)).toBe('[S] 32% 2h55m e: 76.8% , [C] 42%')
  expect(statusLine([short], null, true)).toBe('[S] 32% 2h55m e: 76.8% (前回)')
  expect(statusLine([], 5)).toBe('[C] 5%')
  expect(statusLine([short, week], 42, true, true)).toBe('[S]32%,2h55m,e:76.8%[W]60%,3d12h,e:120.0%(-28h)[C]42%')
})

test('context figures and colours', async () => {
  expect(contextPercent({ window: 200_000 })).toBe(null)
  expect(contextPercent({ tokens: 84_200, window: 200_000 })).toBe(42)
  expect(contextPercent({ tokens: 1, window: 200_000, percent: 41.6 })).toBe(42)
  // an autoCompactWindow below the model's: the fill is over it, as /context counts
  expect(contextPercent({ tokens: 200_000, window: 1_000_000, percent: 20, compactWindow: 400_000 })).toBe(50)
  expect(contextSize({ window: 1_000_000, compactWindow: 400_000 })).toBe(400_000)
  // one not below the model's changes nothing
  expect(contextPercent({ tokens: 200_000, window: 1_000_000, percent: 20, compactWindow: 1_000_000 })).toBe(20)
  expect(contextSize({ window: 200_000, compactWindow: 0 })).toBe(200_000)
  expect(tokens(84_200)).toBe('84.2k')
  expect(tokens(200_000, true)).toBe('200k')
  expect(tokens(1_000_000, true)).toBe('1M')
  expect(tokens(512)).toBe('512')
  expect(contextLevel(30).text).toBe(undefined)
  expect(contextLevel(55).text).toBe('yellow')
  expect(contextLevel(75).text).toBe('#e07830')
  expect(contextLevel(90).text).toBe('red')
})

test('command arguments', async () => {
  const all = { pace: true, context: true, line: true, tiny: false, clock: true, model: true }
  expect(applyArgs(all, 'line off')).toEqual({ ...all, line: false })
  expect(applyArgs(all, 'context')).toEqual({ ...all, context: false })
  expect(applyArgs(all, 'all')).toEqual({ ...all, pace: false, context: false, line: false, clock: false, model: false })
  expect(applyArgs(all, 'clock off')).toEqual({ ...all, clock: false })
  expect(applyArgs({ ...all, clock: false }, 'clock')).toEqual(all)
  expect(applyArgs({ ...all, line: false }, 'line tiny')).toEqual({ ...all, tiny: true })
  expect(applyArgs({ ...all, tiny: true }, 'line on')).toEqual(all)
  expect(applyArgs({ ...all, tiny: true }, 'line off')).toEqual({ ...all, line: false, tiny: true })
  expect(typeof applyArgs(all, 'pace tiny')).toBe('string')
  expect(applyArgs({ ...all, line: false }, 'all')).toEqual(all)
  expect(applyArgs(all, 'all off')).toEqual({ ...all, pace: false, context: false, line: false, clock: false, model: false })
  expect(typeof applyArgs(all, 'constructor')).toBe('string')
  expect(typeof applyArgs(all, 'line maybe')).toBe('string')
})

test('labels sit on the side of the marker with room', async () => {
  const early = meterSvg(pace({ kind: 'five_hour', percentUsed: 5, resetsAt: at(4.5 * HOUR) }, NOW)!)
  expect(early).toContain('text-anchor="start">▼10.0%経過')
  const late = meterSvg(pace({ kind: 'five_hour', percentUsed: 70, resetsAt: at(HOUR) }, NOW)!)
  expect(late).toContain('text-anchor="end">80.0%経過▼')
  expect(late).toContain('text-anchor="end">87.5%見込み▲')
})

test('the pane before any reading', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /まだ/ }))?.text).toContain('まだ使用量の値が無い')
    await ui.unmount()
  }
})

test('the pane with a reading, on every surface', async ($, on) => {
  on('command.register', () => ({ value: { command: 'usage-pace' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('settings.read', () => ({ value: { language: 'japanese' } }))
  on('clock.now', () => ({ value: NOW }))
  on('clock.every', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: [] }))
  const store = new Map<string, unknown>()
  on('store.get', (_, e) => ({ value: store.get(e.key) }))
  on('store.set', (_, e) => {
    store.set(e.key, e.value)
    return { value: undefined }
  })
  on('session.usage', () => ({
    value: {
      startedAt: NOW,
      context: { window: 200_000, percent: 0 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 12.5, resetsAt: at(2 * HOUR) }],
    },
  }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /5時間/ }))?.text).toContain('13%')
    await ui.unmount()
  }
})

test('a new chat shows the last saved reading, and its context', async ($, on) => {
  on('command.register', () => ({ value: { command: 'usage-pace' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('settings.read', () => ({ value: { language: 'japanese' } }))
  on('clock.now', () => ({ value: NOW }))
  on('clock.every', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: [] }))
  const store = new Map<string, unknown>()
  on('store.get', (_, e) => ({ value: store.get(e.key) }))
  on('store.set', (_, e) => {
    store.set(e.key, e.value)
    return { value: undefined }
  })
  on('session.usage', () => ({
    value: { startedAt: NOW, context: { tokens: 150_000, window: 200_000, percent: 75 }, rateLimits: [] },
  }))
  store.set('lastLimits', [
    { kind: 'five_hour', percentUsed: 40, resetsAt: at(HOUR) },
    { kind: 'seven_day', percentUsed: 20, resetsAt: at(-HOUR) },
  ])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /5時間/ }))?.text).toContain('前回の値')
  // the weekly window had reset: left out
  expect(await ui.find({ type: 'Text', text: /週間/ })).toBe(undefined)
  expect((await ui.find({ type: 'Text', text: /コンテキスト/ }))?.text).toContain('75% 使用')
  await ui.unmount()
})

test('the context meter follows an autoCompactWindow below the model window', async ($, on) => {
  on('command.register', () => ({ value: { command: 'usage-pace' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('settings.read', () => ({ value: { language: 'japanese' } }))
  const clock = mock.clock(on, { now: NOW })
  on('ui.panes', () => ({ value: [] }))
  on('ui.status', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  const asked: (string | undefined)[] = []
  on('session.usage', (_, e) => {
    asked.push(e.breakdown)
    const context = { tokens: 200_000, window: 1_000_000, percent: 20 }
    return {
      value: {
        startedAt: NOW,
        context: e.breakdown ? { ...context, breakdown: { rawMaxTokens: 400_000 } } : context,
        rateLimits: [],
      },
    } as never
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()
  // only the local estimate: never the full breakdown, which sends token-count requests
  expect(asked).toContain('summary')
  expect(asked).not.toContain('full')

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const meter = (await ui.find({ type: 'Text', text: /コンテキスト/ }))?.text
  expect(meter).toContain('50% 使用')
  expect((await ui.find({ type: 'Text', text: /\/ 400k/ }))?.text).toContain('200.0k / 400k')
  await ui.unmount()

  // a response's reading keeps the compaction window read before, and drops a breakdown
  const next = { tokens: 300_000, window: 1_000_000, percent: 30, breakdown: {} } as never
  expect(withCompactWindow(next, { window: 1_000_000, compactWindow: 400_000 })).toEqual({
    tokens: 300_000,
    window: 1_000_000,
    percent: 30,
    compactWindow: 400_000,
  })
  expect(withCompactWindow(next, { window: 0 })).toEqual({ tokens: 300_000, window: 1_000_000, percent: 30 })
})

// a chat whose screens, panes and opens the test sets, recording every open and close
function screens(on: On, state: { surfaces: string[]; panes: { id: string; isPlaced: boolean }[]; placed: boolean }) {
  const asked: string[] = []
  on('command.register', () => ({ value: { command: 'usage-pace' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('settings.read', () => ({ value: { language: 'japanese' } }))
  on('ui.status', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('session.surfaces', () => ({ value: state.surfaces }) as never)
  on('ui.panes', () => ({ value: state.panes.map(p => ({ ...p, title: 'usage', isShown: p.isPlaced, isFocused: false })) }) as never)
  on('ui.open', () => {
    asked.push('open')
    return { value: state.placed ? { isPlaced: true } : { isPlaced: false, reason: 'no-surface: no surface is attached' } } as never
  })
  on('ui.close', () => {
    asked.push('close')
    return { value: undefined } as never
  })
  on('session.usage', () => ({
    value: {
      startedAt: NOW,
      context: { tokens: 50_000, window: 200_000, percent: 25 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 12, resetsAt: at(2 * HOUR) }],
    },
  }) as never)
  return asked
}

const bare = (kind: 'composer' | 'bridge') => ({ command: 'usage-pace', args: '', origin: { kind } }) as never

test('no screen to draw the pane: the meters as text, nothing closed', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  const state = { surfaces: [] as string[], panes: [{ id: 'usage-pace', isPlaced: false }], placed: false }
  const asked = screens(on, state)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.settle()
  asked.length = 0

  const ran = await $.command.run(bare('bridge'))
  expect(ran.text).toContain('パネルを描ける画面が無いため文字で表示')
  expect(ran.text).toContain('**5時間** 12%')
  expect(ran.text).toContain('コンテキスト')
  // typed twice: still text, the pane neither closed nor asked again
  expect((await $.command.run(bare('bridge'))).text).toContain('5時間')
  expect(asked).toEqual([])
})

test('through Remote Control: the pane another screen shows stays open', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  const state = { surfaces: ['desktop'], panes: [{ id: 'usage-pace', isPlaced: true }], placed: true }
  const asked = screens(on, state)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()
  asked.length = 0

  const ran = await $.command.run(bare('bridge'))
  expect(ran.text).toContain('パネルは別の画面で表示中のため閉じずに文字で表示')
  expect(ran.text).toContain('**5時間** 12%')
  expect(asked).toEqual([])

  // typed at this computer: closed as before
  expect((await $.command.run(bare('composer'))).text).toBe('使用量のペースを閉じた')
  expect(asked).toEqual(['close'])
})

test('a pane waiting undrawn is opened again, not closed', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  const state = { surfaces: ['desktop'], panes: [{ id: 'usage-pace', isPlaced: false }], placed: false }
  const asked = screens(on, state)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()
  asked.length = 0

  const ran = await $.command.run(bare('composer'))
  expect(asked).toEqual(['open'])
  expect(ran.text).toContain('開けなかった: no-surface')
  expect(ran.text).toContain('**5時間** 12%')

  state.placed = true
  expect((await $.command.run(bare('composer'))).text).toBe('使用量のペースを開いた')
  expect(asked).toEqual(['open', 'open'])
})

test('how the columns of a wide pane are shared', () => {
  expect(splitColumns(89)).toBe(null)
  expect(splitColumns(90)).toEqual({ bars: 44, graphs: 44 })
  expect(splitColumns(120)).toEqual({ bars: 48, graphs: 70 })
  expect(splitColumns(300)).toEqual({ bars: 64, graphs: 234 })
})

test('how many meters go across', () => {
  // a pane beside the chat: stacked
  expect(metersAcross(40, 3)).toBe(1)
  expect(metersAcross(89, 3)).toBe(1)
  // a pane under the chat: as many as fit, never more than there are
  expect(metersAcross(90, 3)).toBe(2)
  expect(metersAcross(160, 3)).toBe(3)
  expect(metersAcross(400, 3)).toBe(3)
  expect(metersAcross(400, 0)).toBe(1)
})

test('a wide pane: bars beside the graphs, or side by side when folded; a narrow one stacks them', async ($, on) => {
  on('command.register', () => ({ value: { command: 'usage-pace' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('settings.read', () => ({ value: { language: 'japanese' } }))
  const clock = mock.clock(on, { now: NOW })
  on('ui.panes', () => ({ value: [] }))
  on('ui.status', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('session.usage', () => ({
    value: {
      startedAt: NOW,
      context: { tokens: 50_000, window: 200_000, percent: 25 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 12, resetsAt: at(2 * HOUR) }],
    },
  }) as never)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()

  const wide = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: 120 } })
  const widths = async () => (await wide.findAll({ type: 'Box' })).map(b => b.props.width).filter(w => w !== undefined)
  // the details unfolded: the bars on the left (40% of 120), the graphs on the right (120 - 48 - 2)
  expect(await widths()).toEqual([48, 70])
  const svgs = (await wide.findAll({ type: 'Svg' })).map(s => s.props.width)
  expect(svgs.slice(0, 2)).toEqual([336, 336])
  expect(svgs.slice(2).every(w => w === 490)).toBe(true)
  expect((await wide.find({ type: 'Text', text: /5時間/ }))?.text).toContain('12%')
  expect((await wide.find({ type: 'Text', text: /コンテキスト/ }))?.text).toContain('25% 使用')

  // folded: the bars side by side, two cells of (120 - 2) / 2 columns, each drawing as wide as its cell
  await wide.press({ key: 'detail' })
  expect((await wide.findAll({ type: 'Box' })).filter(b => b.props.flexWrap === 'wrap')).toHaveLength(1)
  expect(await widths()).toEqual([59, 59])
  expect((await wide.findAll({ type: 'Svg' })).map(s => s.props.width)).toEqual([413, 413])
  await wide.unmount()

  const narrow = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: 40 } })
  expect((await narrow.findAll({ type: 'Box' })).filter(b => b.props.flexWrap === 'wrap')).toHaveLength(0)
  expect((await narrow.find({ type: 'Text', text: /コンテキスト/ }))?.text).toContain('25% 使用')
  await narrow.unmount()
})

test('the language follows Claude Code, else the system locale', async () => {
  expect(pickLanguage('japanese', 'en-US')).toBe('ja')
  expect(pickLanguage('日本語', undefined)).toBe('ja')
  expect(pickLanguage('english', 'ja-JP')).toBe('en')
  expect(pickLanguage(undefined, 'ja-JP')).toBe('ja')
  expect(pickLanguage(undefined, 'en-GB')).toBe('en')
  expect(pickLanguage(undefined, undefined)).toBe('en')
  setLanguage('en')
  try {
    const fast = pace({ kind: 'five_hour', percentUsed: 80, resetsAt: at(2.5 * HOUR) }, NOW)!
    expect(fast.label).toBe('5-hour')
    expect(fast.note).toBe('Reaches 100% 113m before the reset')
    expect(meterSvg(fast)).toContain('50.0% elapsed')
    expect(statusLine([fast], null, true)).toBe('[S] 80% 2h30m e: 160.0% (-113m) (last)')
    expect(resetClock({ resetAt: new Date(2026, 10, 14, 9, 5).getTime(), isWeekly: true })).toBe('Sat 9:05')
  } finally {
    setLanguage('ja')
  }
})

test('the reset time, in local time', () => {
  // 2026-11-14 is a Saturday
  const at9 = new Date(2026, 10, 14, 9, 5).getTime()
  expect(resetClock({ resetAt: at9, isWeekly: false })).toBe('9:05')
  expect(resetClock({ resetAt: at9, isWeekly: true })).toBe('土 9:05')
  expect(resetClock({ resetAt: new Date(2026, 10, 14, 14, 30).getTime(), isWeekly: false })).toBe('14:30')
})

// the usage endpoint's rows, as it answered on a Max plan (2026-11-10)
const USAGE_BODY = {
  five_hour: { utilization: 14, resets_at: at(3 * HOUR) },
  limits: [
    { kind: 'session', group: 'session', percent: 14, severity: 'normal', resets_at: at(3 * HOUR), scope: null, is_active: false },
    { kind: 'weekly_all', group: 'weekly', percent: 88, severity: 'warning', resets_at: at(15 * HOUR), scope: null, is_active: true },
    { kind: 'weekly_scoped', group: 'weekly', percent: 21, severity: 'normal', resets_at: at(15 * HOUR), scope: { model: { id: null, display_name: 'Fable' }, surface: null }, is_active: false },
    { kind: 'weekly_scoped', group: 'weekly', percent: 5, severity: 'normal', resets_at: at(15 * HOUR), scope: { model: null, surface: { display_name: 'Cowork' } }, is_active: false },
  ],
}

test('the per-model weekly windows of the usage endpoint', () => {
  expect(scopedLimits(USAGE_BODY)).toEqual([{ kind: 'seven_day_model', percentUsed: 21, model: 'Fable', resetsAt: at(15 * HOUR) }])
  expect(scopedLimits({})).toEqual([])
  expect(scopedLimits(null)).toEqual([])
  expect(scopedLimits({ limits: [null, 3, { kind: 'weekly_scoped', percent: 'x', scope: { model: { display_name: 'Fable' } } }] })).toEqual([])

  const fable = pace({ kind: 'seven_day_model', percentUsed: 30, model: 'Fable', resetsAt: at(84 * HOUR) }, NOW)!
  expect(fable.label).toBe('Fable')
  expect(fable.tag).toBe('F')
  expect(fable.isWeekly).toBe(true)
  expect(fable.projected).toBe(60)
  expect(modelTag('Sonnet')).toBe('SO')
  expect(modelTag('Opus')).toBe('O')
  expect(modelTag('')).toBe('M')
})

function chat(on: On, store: Map<string, unknown>) {
  on('command.register', () => ({ value: { command: 'usage-pace' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('settings.read', () => ({ value: { language: 'japanese' } }))
  on('ui.panes', () => ({ value: [] }))
  on('store.get', (_, e) => ({ value: store.get(e.key) }))
  on('store.set', (_, e) => {
    store.set(e.key, e.value)
    return { value: undefined }
  })
  on('session.usage', () => ({
    value: {
      startedAt: NOW,
      context: { percent: 0 },
      rateLimits: [{ kind: 'seven_day', percentUsed: 88, resetsAt: at(15 * HOUR) }],
    },
  }) as never)
}

// the command as the person types it
const typed = (args: string) => ({ command: 'usage-pace', args }) as CommandRunInput

test('the Fable gauge: asked once, shown in the pane and the line', async ($, on) => {
  const store = new Map<string, unknown>()
  const clock = mock.clock(on, { now: NOW })
  chat(on, store)
  const asked: string[] = []
  let lastStatus: string | undefined
  on('ui.status', (_, e) => {
    lastStatus = e.text
    return { value: undefined }
  })
  on('session.authorize', () => ({ value: { handle: 'h1', kind: 'bearer' } }))
  on('http.fetch', (_, e) => {
    asked.push(`${e.url} ${e.init?.auth}`)
    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify(USAGE_BODY) } }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()
  expect(asked).toEqual(['https://api.anthropic.com/api/oauth/usage h1'])

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Fable/ }))?.text).toContain('21%')
    await ui.unmount()
  }
  expect(lastStatus).toContain('[F] 21%')

  // a reading shared by the chats: not asked again within 5 minutes
  await $.command.run(typed('model on'))
  await clock.settle()
  expect(asked.length).toBe(1)
  expect(store.get('lastScoped')).toEqual({ at: NOW, limits: scopedLimits(USAGE_BODY) })
})

test('no Fable gauge when it is off, and none past its reset', async ($, on) => {
  const store = new Map<string, unknown>()
  const clock = mock.clock(on, { now: NOW })
  chat(on, store)
  let asked = 0
  on('session.authorize', () => ({ value: { handle: 'h1', kind: 'bearer' } }))
  on('http.fetch', () => {
    asked++
    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify(USAGE_BODY) } }
  })
  store.set('parts', { pace: true, context: true, line: true, tiny: false, clock: true, model: false })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()
  expect(asked).toBe(0)
  let ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /Fable/ })).toBe(undefined)
  await ui.unmount()

  // on again, with a fresh saved reading whose window has reset: not shown, not asked
  store.set('lastScoped', { at: NOW, limits: [{ kind: 'seven_day_model', percentUsed: 50, model: 'Fable', resetsAt: at(-HOUR) }] })
  await $.command.run(typed('model on'))
  await clock.settle()
  expect(asked).toBe(0)
  ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /Fable/ })).toBe(undefined)
  await ui.unmount()
})

test('no first-party credential: no request, no gauge', async ($, on) => {
  const store = new Map<string, unknown>()
  const clock = mock.clock(on, { now: NOW })
  chat(on, store)
  let asked = 0
  on('session.authorize', () => ({ value: null }))
  on('http.fetch', () => {
    asked++
    return { value: { status: 200, ok: true, headers: {}, text: '{}' } }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()
  expect(asked).toBe(0)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /週間/ }))?.text).toContain('88%')
  expect(await ui.find({ type: 'Text', text: /Fable/ })).toBe(undefined)
  await ui.unmount()
})

test('a broken store file: the pane still shows this chat, Fable included', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  on('command.register', () => ({ value: { command: 'usage-pace' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('settings.read', () => ({ value: { language: 'japanese' } }))
  on('ui.panes', () => ({ value: [] }))
  // as the engine answers a store file that is not JSON
  on('store.get', () => {
    throw new Error('store file is malformed')
  })
  on('store.set', () => {
    throw new Error('store file is malformed')
  })
  on('session.usage', () => ({
    value: { startedAt: NOW, context: { percent: 0 }, rateLimits: [{ kind: 'five_hour', percentUsed: 12, resetsAt: at(2 * HOUR) }] },
  }) as never)
  on('session.authorize', () => ({ value: { handle: 'h1', kind: 'bearer' } }))
  on('http.fetch', () => ({ value: { status: 200, ok: true, headers: {}, text: JSON.stringify(USAGE_BODY) } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /5時間/ }))?.text).toContain('12%')
  expect((await ui.find({ type: 'Text', text: /Fable/ }))?.text).toContain('21%')
  await ui.unmount()
})

const MIN = 60_000

test('a history point, and the runs a graph draws', () => {
  const list = [
    { kind: 'five_hour', percentUsed: 32, resetsAt: at(2 * HOUR) },
    { kind: 'seven_day', percentUsed: 60.04, resetsAt: at(84 * HOUR) },
    { kind: 'seven_day_model', percentUsed: 21, model: 'Fable', resetsAt: at(-HOUR) },
  ]
  expect(pointOf(list, NOW)).toEqual([NOW / MIN, 32, 60, null, (NOW + 2 * HOUR) / MIN, (NOW + 84 * HOUR) / MIN, null])
  expect(pointOf([], NOW)).toBe(null)
  expect(savedHistory([[1, 2, 3, null, 4, 5, 6], [1, 2, 3, null, 4, 5], 'x', [1]])).toEqual([[1, 2, 3, null, 4, 5, 6]])
  expect(savedHistory(undefined)).toEqual([])

  const t0 = NOW / MIN
  const points = [
    [t0, 10, null, null, null, null, null],
    [t0 + 5, 12, null, null, null, null, null],
    // 30 minutes with nothing recorded: a gap
    [t0 + 35, 14, null, null, null, null, null],
    [t0 + 40, 2, null, null, null, null, null],
  ] as const
  expect(runs(points as never, p => p[1]).map(r => r.length)).toEqual([2, 2])
  // a fall past `drop` (a reset) starts a run too
  expect(runs(points as never, p => p[1], 5).map(r => r.length)).toEqual([2, 1, 1])
})

test('the history graph and its terminal line', () => {
  const t0 = NOW / MIN
  const points = Array.from({ length: 12 }, (_, i) => [t0 - 55 + i * 5, i * 9, 40, null, t0 + 60, t0 + 3000, null] as never)
  const svg = historySvg(points, { used: 1, reset: 4, ms: 5 * HOUR, label: 'fiveHour' }, '5h', NOW)
  expect(svg).toContain('<polyline')
  expect(svg).toContain('stroke-dasharray')
  // the rise per slot, as bars
  expect(svg).toContain('fill-opacity="0.35"')
  const line = sparkline(points, 1, { from: NOW - 5 * HOUR, to: NOW }, 10)
  expect(line.length).toBe(10)
  // the first 4 hours have nothing recorded
  expect(line.slice(0, 8).trim()).toBe('')
  expect(line.slice(-1)).not.toBe(' ')
})

test('reset to reset, the even pace, bars and hour lines', () => {
  const t0 = NOW / MIN
  // the 5-hour window resets in an hour: it started 4 hours ago
  const points = [
    [t0 - 30, 10, 40, null, t0 + 60, t0 + 3000, null],
    [t0 - 25, 16, 41, null, t0 + 60, t0 + 3000, null],
    [t0 - 20, 20, 41, null, t0 + 60, t0 + 3000, null],
  ] as never as Point[]
  const series = { used: 1, reset: 4, ms: 5 * HOUR, label: 'fiveHour' } as const
  expect(spanOf(points, series, 'window', NOW)).toEqual({ from: NOW + HOUR - 5 * HOUR, to: NOW + HOUR })
  expect(spanOf(points, series, '24h', NOW)).toEqual({ from: NOW - 24 * HOUR, to: NOW })
  // a reset counts what came after it; a small fall is rounding
  const after = [...points, [t0 - 15, 3, 41, null, t0 + 300, t0 + 3000, null], [t0 - 10, 2.5, 41, null, t0 + 300, t0 + 3000, null]] as never as Point[]
  expect(usedPerSlot(after, 1, { from: NOW - HOUR, to: NOW }, 10 * MIN).reduce((a, b) => a + b, 0)).toBe(6 + 4 + 3)
  expect(ticks({ from: NOW - 5 * HOUR + 1, to: NOW }).length).toBe(4)
  const svg = historySvg(points, series, 'window', NOW)
  // one straight dotted line: from the window's start (0%) to its reset (100%)
  expect(svg.match(/stroke-dasharray="3 3"/g)?.length).toBe(1)
  // the even pace per slot: 10 minutes of 5 hours
  expect(svg).toContain('stroke-dasharray="2 3"')
  expect(svg).toContain('最大 +6.0% / 等速 +3.3%(10分ごと)')
  // 16:00 to 21:00 local (JST): the hours between, the ones too near an end left out
  expect(axisLabels({ from: NOW - 5 * HOUR - 23 * MIN, to: NOW + 23 * MIN }, 30, 314).map(l => l.text)).toEqual(['15:37', '17', '18', '19', '20', '21:23'])
})

test('a saved reading: the old list, and with its time', () => {
  const l = [{ kind: 'five_hour', percentUsed: 1 }]
  expect(savedReading(l)).toEqual({ at: 0, limits: l })
  expect(savedReading({ at: 5, limits: l })).toEqual({ at: 5, limits: l })
  expect(savedReading([])).toBe(null)
  expect(savedReading({ at: 'x', limits: l })).toBe(null)
})

test('every chat shows the newest reading: a newer one another chat saved wins', async ($, on) => {
  const store = new Map<string, unknown>()
  const clock = mock.clock(on, { now: NOW })
  chat(on, store)
  on('session.authorize', () => ({ value: null }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()
  // this chat's own reading (88%) is as of the start; another chat saves 90% later
  store.set('lastLimits', { at: NOW + 1, limits: [{ kind: 'seven_day', percentUsed: 90, resetsAt: at(15 * HOUR) }] })
  await clock.advance(60_000)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /週間/ }))?.text).toContain('90%')
  await ui.unmount()
})

test('the details: unfolded under the meters, the graphs, and folded again', async ($, on) => {
  const store = new Map<string, unknown>()
  const clock = mock.clock(on, { now: NOW })
  chat(on, store)
  on('session.authorize', () => ({ value: null }))
  const t0 = NOW / MIN
  store.set('history', Array.from({ length: 6 }, (_, i) => [t0 - 25 + i * 5, 10 + i, 80 + i, null, t0 + 60, t0 + 900, null]))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    // the details start unfolded; the last round folded them
    if (surface === 'desktop') await ui.press({ key: 'detail' })
    await ui.press({ key: 'range-24h' })
    expect((await ui.find({ type: 'Text', text: /使用率の推移/ }))?.text).toContain('24時間')
    expect((await ui.find({ type: 'Text', text: /件/ }))?.text).toContain('6 件')
    await ui.press({ key: 'range-5h' })
    expect((await ui.find({ type: 'Text', text: /使用率の推移/ }))?.text).toContain('5時間')
    await ui.press({ key: 'range-window' })
    expect((await ui.find({ type: 'Text', text: /使用率の推移/ }))?.text).toContain('リセット間')
    // the meters stay above the unfolded details; the same button folds them
    expect((await ui.find({ type: 'Text', text: /リセットまで/ }))?.text).toContain('リセットまで')
    await ui.press({ key: 'detail' })
    expect(await ui.find({ type: 'Text', text: /使用率の推移/ })).toBe(undefined)
    await ui.unmount()
  }
})

test('the meters as text for the chat', () => {
  expect(paceBar(50, 25, 8)).toBe('██┃█░░░░')
  expect(paceBar(10, null, 10)).toBe('█░░░░░░░░░')
  const p = pace({ kind: 'five_hour', percentUsed: 18, resetsAt: new Date(NOW + 2 * HOUR).toISOString() }, NOW)!
  const text = nowText([p], { window: 1_000_000, tokens: 240_000, percent: 24 }, NOW)
  expect(text).toContain('**5時間** 18%')
  expect(text).toContain('経過 60.0%')
  expect(text).toContain('あと 2h 0m')
  expect(text).toContain('**コンテキスト** 24%')
  expect(nowText([], { window: 0 }, NOW)).toContain('まだ読み取りが無い')
})

test('expand / collapse: the details in every chat', async ($, on) => {
  const store = new Map<string, unknown>()
  const clock = mock.clock(on, { now: NOW })
  chat(on, store)
  on('session.authorize', () => ({ value: null }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.settle()
  const ran = await $.command.run({ command: 'usage-pace', args: 'collapse' } as never)
  expect((ran as { text?: string }).text).toContain('折りたたんだ')
  expect(store.get('detail')).toMatchObject({ isOpen: false })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ key: 'range-24h' })).toBe(undefined)
  await ui.unmount()
})
