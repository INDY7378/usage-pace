import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Context, Limit, Parts, Point, Range, Scoped } from '../types'

const PANE = 'usage-pace'

export type Lang = 'ja' | 'en'

const TEXTS = {
  ja: {
    title: '使用量のペース',
    openedAll: '全チャットでパネルを開いた(新しいチャットも開く)',
    closedAll: '全チャットでパネルを閉じた(新しいチャットも閉じたまま)',
    fiveHour: '5時間',
    week: '週間',
    atLimit: '上限に到達',
    reachAhead: (ahead: string) => `リセット${ahead}前に到達見込み`,
    limitTag: '上限',
    staleTag: '前回',
    elapsed: (v: string) => `${v}経過`,
    projected: (v: string) => `${v}見込み`,
    elapsedShort: '経過',
    projectedShort: '見込み',
    nowTitle: (at: string) => `使用量のペース(${at} 時点)`,
    resetIn: (clock: string, left: string) => `${clock} リセット(あと ${left})`,
    noReading: 'まだ読み取りが無い(最初の返答の後に出る)',
    used: '使用',
    untilReset: 'リセットまで',
    resetClock: (c: string) => `(${c})`,
    weekdays: ['日', '月', '火', '水', '木', '金', '土'],
    staleValue: '前回の値',
    noUsage: 'まだ使用量の値が無い(Claude の返答が来ると出る)',
    context: 'コンテキスト',
    noContext: 'コンテキスト: まだ値が無い(Claude の返答が来ると出る)',
    nothing: '表示するものが無い(/usage-pace pace on などで出す)',
    detail: '詳細',
    expanded: '全チャットの詳細を展開した',
    collapsed: '全チャットの詳細を折りたたんだ',
    historyTitle: '使用率の推移',
    ranges: { window: 'リセット間', '5h': '5時間', '24h': '24時間', '7d': '7日', '30d': '30日' },
    barsLabel: (most: string, even: string, slot: string) => `最大 +${most}% / 等速 +${even}%(${slot}ごと)`,
    buckets: { '10m': '10分', '30m': '30分', '1h': '1時間', '6h': '6時間', '1d': '1日' },
    noHistory: 'まだ記録が無い(5分ごとに記録する。どれかのチャットが開いている間だけ)',
    historyNote: (n: number, since: string) => `${n} 件(${since} から、5分ごと)。線は使用率、点線は経過(開始からリセットまで等倍のペース)、棒は区間ごとに使った量(右上が最大の棒と等速の量、横の破線が等速)、縦の薄い線は毎時か毎日、空白は記録の無い間`,
    usedLine: '使用率',
    compactStart: 'compact を始めた',
    compactSkip: (why: string) => `compact しなかった: ${why}`,
    compactDone: 'compact した',
    closed: '使用量のペースを閉じた',
    opened: '使用量のペースを開いた',
    notOpened: (why: string) => `開けなかった: ${why}`,
    noSurface: 'パネルを描ける画面が無いため文字で表示(画面がつながったらパネルを開く)',
    paneElsewhere: 'パネルは別の画面で表示中のため閉じずに文字で表示',
    description: '使用量のペースの表示を切り替える',
    names: { pace: '使用率のペース', context: 'コンテキスト', line: '入力欄の下の1行', clock: 'リセットの時刻', model: 'モデル別の週間' },
    usage: [
      '/usage-pace               パネルの開閉',
      '/usage-pace <part> [on|off]  表示の切り替え(on/off を省くと反転)',
      '    part: pace(使用率のペース) / context(コンテキスト) / line(入力欄の下の1行)',
      '          clock(パネルの見出しにリセットの時刻) / model(モデル別の週間: Fable) / all',
      '/usage-pace line tiny     入力欄の下の1行を詰めて出す(line on で元に戻る)',
      '/usage-pace status        今の設定',
      '/usage-pace now           今の使用量を文字でチャットに出す(スマホでも見える)',
      '/usage-pace open|close    全チャットでパネルを開く / 閉じる(新しいチャットも従う)',
      '/usage-pace expand|collapse  全チャットの詳細を展開 / 折りたたみ',
    ],
  },
  en: {
    title: 'Usage pace',
    openedAll: 'Opened the pane in every chat (new chats open it too)',
    closedAll: 'Closed the pane in every chat (new chats keep it closed)',
    fiveHour: '5-hour',
    week: 'Weekly',
    atLimit: 'Limit reached',
    reachAhead: (ahead: string) => `Reaches 100% ${ahead} before the reset`,
    limitTag: 'limit',
    staleTag: 'last',
    elapsed: (v: string) => `${v} elapsed`,
    projected: (v: string) => `${v} projected`,
    elapsedShort: 'elapsed',
    projectedShort: 'projected',
    nowTitle: (at: string) => `Usage pace (as of ${at})`,
    resetIn: (clock: string, left: string) => `resets ${clock} (in ${left})`,
    noReading: 'No reading yet (it comes with the first response)',
    used: 'used',
    untilReset: 'resets in',
    resetClock: (c: string) => ` (${c})`,
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    staleValue: 'last reading',
    noUsage: 'No usage figures yet (they come with a reply from Claude)',
    context: 'Context',
    noContext: 'Context: no figures yet (they come with a reply from Claude)',
    nothing: 'Nothing to show (turn a part on, e.g. /usage-pace pace on)',
    detail: 'Details',
    expanded: 'Unfolded the details in every chat',
    collapsed: 'Folded the details in every chat',
    historyTitle: 'Usage over time',
    ranges: { window: 'Reset to reset', '5h': '5 hours', '24h': '24 hours', '7d': '7 days', '30d': '30 days' },
    barsLabel: (most: string, even: string, slot: string) => `most +${most}% / even +${even}% (per ${slot})`,
    buckets: { '10m': '10 min', '30m': '30 min', '1h': '1 hour', '6h': '6 hours', '1d': '1 day' },
    noHistory: 'Nothing recorded yet (a point every 5 minutes, while any chat is open)',
    historyNote: (n: number, since: string) => `${n} points (since ${since}, every 5 minutes). Line: used; dotted: elapsed (an even pace from the window's start to its reset); bars: used in each slot (the top right gives the tallest and the even pace; the dashed level line is the even pace); faint lines: each hour or day; gaps: nothing recorded`,
    usedLine: 'used',
    compactStart: 'Compacting',
    compactSkip: (why: string) => `Not compacted: ${why}`,
    compactDone: 'Compacted',
    closed: 'Closed the usage pace',
    opened: 'Opened the usage pace',
    notOpened: (why: string) => `Could not open: ${why}`,
    noSurface: 'No screen here draws the pane: shown as text (the pane opens when a screen attaches)',
    paneElsewhere: 'The pane is open on another screen: left open, shown as text',
    description: 'Show or hide the parts of the usage pace',
    names: { pace: 'Usage pace', context: 'Context', line: 'Line under the prompt', clock: 'Reset time', model: 'Per-model weekly' },
    usage: [
      '/usage-pace               open or close the pane',
      '/usage-pace <part> [on|off]  show or hide a part (no on/off: flip it)',
      '    part: pace (usage pace) / context (context) / line (line under the prompt)',
      '          clock (reset time in the pane headings) / model (per-model weekly: Fable) / all',
      '/usage-pace line tiny     the line under the prompt, packed (line on: back to full)',
      '/usage-pace status        the current settings',
      '/usage-pace now           the usage now, as text in the chat (the phone shows it too)',
      '/usage-pace open|close    open or close the pane in every chat (new chats follow)',
      '/usage-pace expand|collapse  unfold or fold the details in every chat',
    ],
  },
} as const

type Texts = { [K in keyof (typeof TEXTS)['ja']]: (typeof TEXTS)['ja'][K] extends (...a: infer A) => string ? (...a: A) => string : (typeof TEXTS)['ja'][K] extends string ? string : (typeof TEXTS)['ja'][K] extends readonly string[] ? readonly string[] : K extends 'ranges' ? Record<Range, string> : K extends 'buckets' ? Record<Bucket, string> : Record<Part, string> }

// The language of this session, set from Claude Code's language at start.
let T: Texts = TEXTS.ja
export function setLanguage(lang: Lang): void {
  T = TEXTS[lang]
}

/** Claude Code's `language` setting, else the system locale: Japanese or English. */
export function pickLanguage(setting: unknown, locale: string | undefined): Lang {
  if (typeof setting === 'string' && setting.trim() !== '') return /^(ja|japanese|日本)/i.test(setting.trim()) ? 'ja' : 'en'
  return locale !== undefined && /^ja/i.test(locale) ? 'ja' : 'en'
}

async function detectLanguage($: EngineInterface): Promise<Lang> {
  let setting: unknown
  try {
    setting = await $.settings.read({ key: 'language' })
  } catch {}
  let locale: string | undefined
  try {
    locale = Intl.DateTimeFormat().resolvedOptions().locale
  } catch {}
  if (locale === undefined || locale === 'en-US') {
    try {
      locale = (await $.env.get('LANG')) ?? locale
    } catch {}
  }
  return pickLanguage(setting, locale)
}
const MINUTE = 60_000
const HOUR = 60 * MINUTE

// Change a tag when its value's fields change: it declines what an earlier version stored.
const limits = atom({ plugin: 'usage-pace', key: 'limits' } as const, [], { shape: 'limits-1' })
const stale = atom({ plugin: 'usage-pace', key: 'stale' } as const, false)
const context = atom({ plugin: 'usage-pace', key: 'context' } as const, { window: 0 }, { shape: 'context-1' })
const scoped = atom({ plugin: 'usage-pace', key: 'scoped' } as const, [], { shape: 'scoped-1' })
const ALL_ON: Parts = { pace: true, context: true, line: true, tiny: false, clock: true, model: true }
const parts = atom({ plugin: 'usage-pace', key: 'parts' } as const, ALL_ON, { shape: 'parts-4' })
// The pane's page and the history's range: this chat's own
const detailOpen = atom({ plugin: 'usage-pace', key: 'detailOpen' } as const, true)
const range = atom({ plugin: 'usage-pace', key: 'range' } as const, '24h' as Range)
// When this chat's own reading came with a response, epoch ms; 0 before the first
const ownAt = atom({ plugin: 'usage-pace', key: 'ownAt' } as const, 0)
// Bumped once a minute so the elapsed share moves between responses (no request is made).
const tick = atom({ plugin: 'usage-pace', key: 'tick' } as const, 0)

// $.store keys, shared by every chat
const STORE_LIMITS = 'lastLimits'
const STORE_PARTS = 'parts'
const STORE_SCOPED = 'lastScoped'
const STORE_HISTORY = 'history'
const STORE_DETAIL = 'detail'

type StoreValue = Parameters<EngineInterface['store']['set']>[1]

/** $.store.get, which throws on a broken store file: the read then has nothing, and the mod goes on. */
async function storeGet($: EngineInterface, key: string): Promise<unknown> {
  try {
    return await $.store.get(key)
  } catch {
    return undefined
  }
}

/** $.store.set; a write the store refuses is lost, the chat keeps its own values. */
async function storeSet($: EngineInterface, key: string, value: StoreValue): Promise<void> {
  try {
    await $.store.set(key, value)
  } catch {}
}

const WINDOWS: Record<string, { label: 'fiveHour' | 'week'; tag: string; ms: number; unit: 'm' | 'h' }> = {
  five_hour: { label: 'fiveHour', tag: 'S', ms: 5 * HOUR, unit: 'm' },
  seven_day: { label: 'week', tag: 'W', ms: 7 * 24 * HOUR, unit: 'h' },
  // a per-model weekly window (Fable): its label and tag come from the model
  seven_day_model: { label: 'week', tag: 'M', ms: 7 * 24 * HOUR, unit: 'h' },
}

/** The tag of a model's window: its first letter, two when that one is taken (S, W, C). */
export function modelTag(model: string): string {
  const letters = model.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  if (letters === '') return 'M'
  return ['S', 'W', 'C'].includes(letters.charAt(0)) ? letters.slice(0, 2) : letters.charAt(0)
}

export type Pace = {
  label: string
  tag: string
  used: number
  elapsed: number
  projected: number | null
  remainingMs: number
  /** The reset time, epoch ms. */
  resetAt: number
  /** The weekly window: its reset time reads with the weekday. */
  isWeekly: boolean
  /** How long before the reset the pace reaches 100% ("113m", "84h"); null when it does not. */
  ahead: string | null
  note: string | null
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function duration(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / MINUTE))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days > 0) return `${days}d ${hours}h`
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

/** The reset time in local time: "14:30", or "土 9:00" / "Sat 9:00" for the weekly window. */
export function resetClock(p: Pick<Pace, 'resetAt' | 'isWeekly'>): string {
  const d = new Date(p.resetAt)
  const time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
  return p.isWeekly ? `${T.weekdays[d.getDay()]} ${time}` : time
}

/** duration() without spaces, at most two units: "2h55m", "5d19h", "43m". */
export const shortDuration = (ms: number) => duration(ms).replace(' ', '')

/** The figures of one window at `now`; null for a window of unknown length or reset time. */
export function pace(limit: Limit, now: number): Pace | null {
  const window = WINDOWS[limit.kind]
  const resetAt = limit.resetsAt ? Date.parse(limit.resetsAt) : NaN
  if (!window || Number.isNaN(resetAt)) return null
  const remainingMs = clamp(resetAt - now, 0, window.ms)
  const elapsed = (1 - remainingMs / window.ms) * 100
  const used = limit.percentUsed
  const projected = elapsed >= 0.1 ? (used / elapsed) * 100 : null
  let ahead: string | null = null
  let note: string | null = null
  if (used >= 100) {
    note = T.atLimit
  } else if (projected !== null && projected > 100 && used > 0) {
    const reachInMs = ((100 - used) * (elapsed / 100) * window.ms) / used
    const aheadMs = remainingMs - reachInMs
    ahead = window.unit === 'm' ? `${Math.round(aheadMs / MINUTE)}m` : `${Math.round(aheadMs / HOUR)}h`
    note = T.reachAhead(ahead)
  }
  const label = limit.model ?? T[window.label]
  const tag = limit.model !== undefined ? modelTag(limit.model) : window.tag
  return { label, tag, used, elapsed, projected, remainingMs, resetAt, isWeekly: window.unit === 'h', ahead, note }
}

const pct = (v: number) => `${v.toFixed(1)}%`
// The windows report whole percents in practice: no decimals for the used share.
const usedPct = (v: number) => `${Math.round(v)}%`

// a meter's least columns side by side: its heading and the reset time fit on a line
const METER_COLUMNS = 44
const METER_GAP = 2

/** How many meters go across a pane `columns` wide: as many as fit, at least one, at most `count`. */
export function metersAcross(columns: number, count: number): number {
  return clamp(Math.floor((columns + METER_GAP) / (METER_COLUMNS + METER_GAP)), 1, Math.max(1, count))
}

/**
 * The bars' and the graphs' columns side by side in a pane `columns` wide: the bars 40% (44 to 64
 * columns), the graphs the rest; null where the graphs would get under 44 (stacked instead).
 */
export function splitColumns(columns: number): { bars: number; graphs: number } | null {
  const bars = clamp(Math.floor(columns * 0.4), METER_COLUMNS, 64)
  const graphs = columns - bars - METER_GAP
  return graphs >= METER_COLUMNS ? { bars, graphs } : null
}

/** Fixed pixels, so the drawing is not scaled to the pane (about 7 px a column). */
function svgWidthOf(columns: number): number {
  return Math.round(clamp(columns * 7, 240, 720))
}

/** The window the fill is measured against: the compaction window when it is set below the model's. */
export function contextSize(c: Context): number {
  return c.compactWindow !== undefined && c.compactWindow > 0 && c.compactWindow < c.window ? c.compactWindow : c.window
}

/** The context fill as a whole percent; null before the first response of the chat. */
export function contextPercent(c: Context): number | null {
  const size = contextSize(c)
  // the engine's percent is over the model's window: over a smaller compaction window, count again
  if (size === c.window && c.percent !== undefined) return Math.round(c.percent)
  if (c.tokens === undefined || size <= 0) return null
  return clamp(Math.round((c.tokens / size) * 100), 0, 100)
}

/** 512, 84.2k, 1.2M; `trim` drops a ".0" (200k, 1M). */
export function tokens(n: number, trim = false): string {
  const text = n < 1000 ? `${n}` : n < 1_000_000 ? `${(n / 1000).toFixed(1)}k` : `${(n / 1_000_000).toFixed(1)}M`
  return trim ? text.replace('.0', '') : text
}

/** The context colour by its fill: plain, then yellow, orange and red. */
export function contextLevel(percent: number): { bar: string; text?: string } {
  if (percent >= 85) return { bar: '#d05050', text: 'red' }
  if (percent >= 70) return { bar: '#e07830', text: '#e07830' }
  if (percent >= 50) return { bar: '#d0b030', text: 'yellow' }
  return { bar: '#4a90d9' }
}

/**
 * The status line: "[S] 32% 2h55m e: 76.8% , [W] 34% 5d19h e: 200.9% (-84h) , [C] 42%".
 * Tiny: "[S]32%,2h55m,e:76.8%[W]34%,5d19h,e:200.9%(-84h)[C]42%", without the stale tag.
 */
export function statusLine(paces: Pace[], contextPct: number | null = null, isStale = false, tiny = false): string | undefined {
  if (tiny) {
    const items = paces.map(p => {
      const estimate = p.projected === null ? '-' : pct(p.projected)
      const tail = p.used >= 100 ? `(${T.limitTag})` : p.ahead ? `(-${p.ahead})` : ''
      return `[${p.tag}]${usedPct(p.used)},${shortDuration(p.remainingMs)},e:${estimate}${tail}`
    })
    if (contextPct !== null) items.push(`[C]${contextPct}%`)
    return items.length === 0 ? undefined : items.join('')
  }
  const items = paces.map(p => {
    const estimate = p.projected === null ? '-' : pct(p.projected)
    const tail = p.used >= 100 ? ` (${T.limitTag})` : p.ahead ? ` (-${p.ahead})` : ''
    return `[${p.tag}] ${usedPct(p.used)} ${shortDuration(p.remainingMs)} e: ${estimate}${tail}`
  })
  if (isStale && items.length > 0) items[items.length - 1] += ` (${T.staleTag})`
  if (contextPct !== null) items.push(`[C] ${contextPct}%`)
  return items.length === 0 ? undefined : items.join(' , ')
}

/** A text bar, `cells` wide: the used share filled, the elapsed share marked with ┃. */
export function paceBar(used: number, elapsed: number | null, cells = 20): string {
  const filled = Math.round((clamp(used, 0, 100) / 100) * cells)
  const bar = [...'█'.repeat(filled) + '░'.repeat(cells - filled)]
  if (elapsed !== null) bar[Math.min(cells - 1, Math.floor((clamp(elapsed, 0, 100) / 100) * cells))] = '┃'
  return bar.join('')
}

/** The meters as a few lines of markdown, for the chat: what every screen, the phone's too, shows. */
export function nowText(paces: Pace[], c: Context, at: number, isStale = false): string {
  const d = new Date(at)
  const lines = [`**${T.nowTitle(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`)}**`, '']
  if (paces.length === 0) lines.push(T.noReading)
  for (const p of paces) {
    const estimate = p.projected === null ? '-' : pct(p.projected)
    const stale = isStale ? ` (${T.staleTag})` : ''
    lines.push(`**${p.label}** ${usedPct(p.used)}${stale} \`${paceBar(p.used, p.elapsed)}\``)
    const details = [`${T.elapsedShort} ${pct(p.elapsed)}`, `${T.projectedShort} ${estimate}`, T.resetIn(resetClock(p), duration(p.remainingMs))]
    lines.push(`${details.join(' · ')}${p.note !== null ? ` · ${p.note}` : ''}`, '')
  }
  const percent = contextPercent(c)
  if (percent !== null && c.tokens !== undefined) {
    lines.push(`**${T.context}** ${percent}% \`${paceBar(percent, null)}\` ${tokens(c.tokens)} / ${tokens(contextSize(c), true)}`)
  }
  return lines.join('\n').trim()
}

async function currentPaces($: EngineInterface): Promise<Pace[]> {
  const now = await $.clock.now()
  const isStale = await read($, stale)
  const shown = await read($, parts)
  const own = (await read($, limits))
    // a saved window whose reset has passed tells nothing until the next reading
    .filter(l => !isStale || (l.resetsAt !== undefined && Date.parse(l.resetsAt) > now))
  // the per-model windows are a saved reading too: one whose reset has passed is left out
  const models = shown.model ? (await read($, scoped)).filter(l => l.resetsAt !== undefined && Date.parse(l.resetsAt) > now) : []
  return [...own, ...models].map(l => pace(l, now)).filter((p): p is Pace => p !== null)
}

/** Text beside a marker: to its right in the left half, to its left in the right half. */
function markerText(x: number, y: number, arrow: string, text: string, width: number): string {
  const isLeft = x < width / 2
  const anchor = isLeft ? 'start' : 'end'
  const label = isLeft ? `${arrow}${text}` : `${text}${arrow}`
  return `<text x="${isLeft ? x - 5 : x + 5}" y="${y}" text-anchor="${anchor}">${label}</text>`
}

/** width: CSS pixels of the drawing; the text keeps its size at any width. */
export function meterSvg(p: Pace, width = 320): string {
  const x = (v: number) => (clamp(v, 0, 100) / 100) * width
  const usedColor = p.used >= 100 ? '#d05050' : '#4a90d9'
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 58" width="${width}" height="58" font-family="sans-serif" font-size="11" fill="#b4b4b4">`,
    `<rect x="0" y="22" width="${width}" height="12" rx="3" fill="#80808040"/>`,
    `<rect x="0" y="22" width="${x(p.used)}" height="12" rx="3" fill="${usedColor}"/>`,
    `<rect x="${x(p.elapsed) - 1}" y="17" width="2" height="22" fill="#e0a030"/>`,
    markerText(x(p.elapsed), 13, '▼', T.elapsed(pct(p.elapsed)), width),
  ]
  if (p.projected !== null) {
    const over = p.projected > 100
    parts.push(`<rect x="${x(p.projected) - 1}" y="17" width="2" height="22" fill="${over ? '#d05050' : '#50a060'}"/>`)
    parts.push(markerText(x(p.projected), 52, '▲', T.projected(pct(p.projected)), width))
  }
  parts.push('</svg>')
  return parts.join('')
}

export function contextSvg(percent: number, width = 320): string {
  const fill = (clamp(percent, 0, 100) / 100) * width
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 14" width="${width}" height="14">`,
    `<rect x="0" y="1" width="${width}" height="12" rx="3" fill="#80808040"/>`,
    `<rect x="0" y="1" width="${fill}" height="12" rx="3" fill="${contextLevel(percent).bar}"/>`,
    '</svg>',
  ].join('')
}

function textBar(percent: number): string {
  const cells = 24
  const filled = Math.round((clamp(percent, 0, 100) / 100) * cells)
  return '█'.repeat(filled) + '░'.repeat(cells - filled)
}

function isLimitList(v: unknown): v is Limit[] {
  return (
    Array.isArray(v) &&
    v.every(l => typeof l === 'object' && l !== null && typeof l.kind === 'string' && typeof l.percentUsed === 'number')
  )
}

function isParts(v: unknown): v is Parts {
  const p = v as Parts
  return typeof v === 'object' && v !== null && [p.pace, p.context, p.line].every(b => typeof b === 'boolean')
}

/** A saved setting, from before `tiny`, `clock` and `model` too. */
function savedParts(v: unknown): Parts | null {
  if (!isParts(v)) return null
  return { pace: v.pace, context: v.context, line: v.line, tiny: v.tiny === true, clock: v.clock !== false, model: v.model !== false }
}

const USAGE_URL = 'https://api.anthropic.com/api/oauth/usage'
// the engine keeps its own reading of the endpoint 5 minutes: no need to ask sooner
const SCOPED_EVERY = 5 * MINUTE

/** The per-model weekly windows (Fable) of a usage endpoint body; [] when it has none. */
export function scopedLimits(body: unknown): Limit[] {
  const rows = (body as { limits?: unknown } | null)?.limits
  if (!Array.isArray(rows)) return []
  const list: Limit[] = []
  for (const row of rows) {
    const r = row as { kind?: unknown; percent?: unknown; resets_at?: unknown; scope?: { model?: { display_name?: unknown } | null } | null } | null
    const model = r?.scope?.model?.display_name
    if (r?.kind !== 'weekly_scoped' || typeof model !== 'string' || model === '' || typeof r.percent !== 'number') continue
    const limit: Limit = { kind: 'seven_day_model', percentUsed: r.percent, model }
    if (typeof r.resets_at === 'string') limit.resetsAt = r.resets_at
    list.push(limit)
  }
  return list
}

function isScoped(v: unknown): v is Scoped {
  const s = v as Scoped
  return typeof v === 'object' && v !== null && typeof s.at === 'number' && isLimitList(s.limits)
}

// a turn has ended since the endpoint was last asked: its reading may have moved
let isScopedDirty = true
let scopedAsking: Promise<void> | null = null

/**
 * The per-model weekly windows: `$.session.usage()` does not carry them, so the
 * usage endpoint is asked, with the session's credential held by the host. At
 * most once in 5 minutes, shared by every chat, and only after a turn has ended
 * (or when the chat starts).
 */
async function refreshScoped($: EngineInterface): Promise<void> {
  if (!(await read($, parts)).model) return
  if (scopedAsking) return scopedAsking
  scopedAsking = (async () => {
    const now = await $.clock.now()
    const saved = await storeGet($, STORE_SCOPED)
    const last = isScoped(saved) ? saved : null
    if (last && (!isScopedDirty || now - last.at < SCOPED_EVERY)) {
      await update($, scoped, () => last.limits)
      return
    }
    isScopedDirty = false
    let list = last?.limits ?? []
    try {
      const auth = await $.session.authorize()
      if (auth) {
        const res = await $.http.fetch(USAGE_URL, { auth: auth.handle, headers: { 'Content-Type': 'application/json' } })
        if (res.ok) list = scopedLimits(JSON.parse(res.text))
      }
    } catch {}
    // a failed ask waits the same 5 minutes, keeping the last reading
    await storeSet($, STORE_SCOPED, { at: now, limits: list })
    await update($, scoped, () => list)
  })().finally(() => {
    scopedAsking = null
  })
  return scopedAsking
}

async function drawStatus($: EngineInterface): Promise<void> {
  const shown = await read($, parts)
  if (!shown.line) {
    $.ui.status(undefined)
    return
  }
  $.ui.status(statusLine(await currentPaces($), contextPercent(await read($, context)), await read($, stale), shown.tiny))
}

/** A saved reading and when it came; one saved before 0.6 has no time and counts as oldest. */
export function savedReading(v: unknown): { at: number; limits: Limit[] } | null {
  if (isLimitList(v)) return v.length > 0 ? { at: 0, limits: v } : null
  const r = v as { at?: unknown; limits?: unknown } | null
  if (typeof r?.at !== 'number' || !isLimitList(r.limits) || r.limits.length === 0) return null
  return { at: r.at, limits: r.limits }
}

/**
 * A reading that came with a response of this chat, at `at`: kept, and saved
 * for the other chats unless one of them saved a newer one.
 */
async function takeLimits($: EngineInterface, list: readonly Limit[], at: number): Promise<void> {
  const copy = list.map(r => ({ ...r }))
  await update($, ownAt, () => at)
  const saved = savedReading(await storeGet($, STORE_LIMITS))
  if (saved && saved.at > at) {
    await showNewest($, copy, at)
    return
  }
  await update($, limits, () => copy)
  await update($, stale, () => false)
  await storeSet($, STORE_LIMITS, { at, limits: copy })
}

/**
 * The newer of this chat's own reading and the one any chat saved last, so
 * every chat shows the same figures. The saved one is tagged "last reading".
 */
async function showNewest($: EngineInterface, own: readonly Limit[], at: number): Promise<void> {
  const saved = savedReading(await storeGet($, STORE_LIMITS))
  if (saved && (own.length === 0 || saved.at > at)) {
    await update($, limits, () => saved.limits)
    await update($, stale, () => true)
    return
  }
  if (own.length > 0) {
    const copy = own.map(r => ({ ...r }))
    await update($, limits, () => copy)
    await update($, stale, () => false)
  }
}

/** The figures the last API response reported, as the status line has them: no request is made. */
async function refresh($: EngineInterface): Promise<void> {
  const usage = await $.session.usage()
  let at = await read($, ownAt)
  // a reading this chat had before the mod loaded: as of now
  if (usage.rateLimits.length > 0 && at === 0) {
    at = await $.clock.now()
    await takeLimits($, usage.rateLimits, at)
  } else {
    await showNewest($, usage.rateLimits, at)
  }
  await update($, context, prev => withCompactWindow(usage.context, prev))
  await drawStatus($)
  // not waited for: a slow endpoint must not hold the hook (the pane redraws on the write)
  void refreshScoped($)
    .then(() => drawStatus($))
    .catch(() => {})
  void refreshCompactWindow($)
    .then(() => drawStatus($))
    .catch(() => {})
}

/** A new reading of the window, keeping the compaction window read before (it changes with the model or settings only). */
export function withCompactWindow(next: Context, prev: Context): Context {
  const { breakdown: _, ...figures } = next as Context & { breakdown?: unknown }
  return prev.compactWindow !== undefined ? { ...figures, compactWindow: prev.compactWindow } : { ...figures }
}

/**
 * The window /context measures against: the model's, or an `autoCompactWindow` set below it (by model in
 * the settings, by the environment or by the account). Only the breakdown carries it; `summary` estimates
 * on this machine and sends no request.
 */
async function refreshCompactWindow($: EngineInterface): Promise<void> {
  const usage = await $.session.usage({ breakdown: 'summary' })
  const size = usage.context.breakdown?.rawMaxTokens
  if (size === undefined || !(size > 0)) return
  await update($, context, c => ({ ...c, compactWindow: size }))
}

const HISTORY_EVERY = 5 * MINUTE
// when this chat last added a point or found a recent one (module state: a reload reads again)
let lastRecordAt = 0
// 60 days of a point every 5 minutes, about 0.7 MB
const HISTORY_MAX = 60 * 24 * 12

function isPoint(v: unknown): v is Point {
  return Array.isArray(v) && typeof v[0] === 'number' && v.length === 7
}

/** The saved history, oldest first; [] when there is none or it is broken. */
export function savedHistory(v: unknown): Point[] {
  return Array.isArray(v) ? v.filter(isPoint) : []
}

/** One point from the shown windows: minutes, the used shares and the reset times in minutes. */
export function pointOf(list: readonly Limit[], now: number): Point | null {
  const find = (kind: string) => list.find(l => l.kind === kind && (l.resetsAt === undefined || Date.parse(l.resetsAt) > now))
  const minutes = (iso: string | undefined) => (iso === undefined ? null : Math.round(Date.parse(iso) / MINUTE))
  const s = find('five_hour')
  const w = find('seven_day')
  const f = find('seven_day_model')
  if (!s && !w && !f) return null
  const used = (l: Limit | undefined) => (l === undefined ? null : Math.round(l.percentUsed * 10) / 10)
  return [Math.round(now / MINUTE), used(s), used(w), used(f), minutes(s?.resetsAt), minutes(w?.resetsAt), minutes(f?.resetsAt)]
}

// The history as last read or written by this chat: the details redraw every
// minute, and the history (up to 0.7 MB) changes only every 5 minutes.
let historyCache: { at: number; points: Point[] } | null = null

async function history($: EngineInterface): Promise<Point[]> {
  const now = await $.clock.now()
  if (historyCache && now - historyCache.at < HISTORY_EVERY) return historyCache.points
  const points = await history($)
  historyCache = { at: now, points }
  return points
}

// when this chat last took the folding every chat was told (module state: a reload takes it again)
let detailTakenAt = -1

/** The folding a `/usage-pace expand|collapse` set for every chat, taken once per change. */
async function pullDetail($: EngineInterface): Promise<void> {
  const v = (await storeGet($, STORE_DETAIL)) as { isOpen?: unknown; at?: unknown } | null | undefined
  if (typeof v?.isOpen !== 'boolean' || typeof v.at !== 'number' || v.at <= detailTakenAt) return
  detailTakenAt = v.at
  const isOpen = v.isOpen
  await update($, detailOpen, () => isOpen)
}

/** Adds a point every 5 minutes, shared by every chat: a chat that finds a recent one adds none. */
async function recordHistory($: EngineInterface): Promise<void> {
  const now = await $.clock.now()
  // the history is large: read it only once a point may be due
  if (now - lastRecordAt < HISTORY_EVERY - MINUTE / 2) return
  const shown = [...(await read($, limits)), ...(await read($, scoped))]
  const point = pointOf(shown, now)
  if (!point) return
  const list = savedHistory(await storeGet($, STORE_HISTORY))
  historyCache = { at: now, points: list }
  const last = list[list.length - 1]
  if (last && (point[0] - last[0]) * MINUTE < HISTORY_EVERY - MINUTE / 2) {
    lastRecordAt = last[0] * MINUTE
    return
  }
  lastRecordAt = now
  list.push(point)
  const kept = list.slice(-HISTORY_MAX)
  historyCache = { at: now, points: kept }
  await storeSet($, STORE_HISTORY, kept)
}

/**
 * The same compaction /compact makes. `$.session.compact` is not there in a
 * desktop (SDK) session: there the command goes in as a prompt, run once idle.
 */
async function compactNow($: EngineInterface): Promise<void> {
  try {
    $.ui.toast(T.compactStart)
    const result = await $.session.compact()
    $.ui.toast(result.skip !== undefined ? T.compactSkip(result.skip) : T.compactDone)
    await refresh($)
    return
  } catch {}
  // compact runs longer than a hook may wait (10s): start it and return
  $.command.run({ command: 'compact' }).catch(() =>
    $.prompt.submit({ text: '/compact', asUser: true }).catch(() => {}),
  )
}

async function setPaneShown($: EngineInterface, shown: Parts): Promise<void> {
  const isOpen = (await $.ui.panes()).some(pane => pane.id === PANE)
  const wants = shown.pace || shown.context
  if (wants && !isOpen) await $.ui.open({ id: PANE, title: T.title })
  if (!wants && isOpen) await $.ui.close({ id: PANE })
}

type Part = 'pace' | 'context' | 'line' | 'clock' | 'model'
const PART_KEYS: Part[] = ['pace', 'context', 'line', 'clock', 'model']
const usage = () => T.usage.join('\n')

const describe = (p: Parts) =>
  PART_KEYS.map(k => `${T.names[k]}: ${p[k] ? (k === 'line' && p.tiny ? 'tiny' : 'on') : 'off'}`).join('\n')

/** "context off" -> the parts after it; a string is the reason it was not understood. */
export function applyArgs(current: Parts, args: string): Parts | string {
  const [target, value, ...rest] = args.trim().toLowerCase().split(/\s+/)
  if (rest.length > 0) return usage()
  if (target === 'line' && value === 'tiny') return { ...current, line: true, tiny: true }
  if (value !== undefined && value !== 'on' && value !== 'off') return usage()
  // "line on" is the full line again
  if (target === 'line' && value === 'on') return { ...current, line: true, tiny: false }
  const keys: Part[] = target === 'all' ? PART_KEYS : PART_KEYS.filter(k => k === target)
  if (keys.length === 0) return usage()
  const next = { ...current }
  // "all" without on/off: everything on unless everything already is
  const allOn = keys.every(k => current[k])
  for (const k of keys) next[k] = value === undefined ? (target === 'all' ? !allOn : !current[k]) : value === 'on'
  return next
}

export const RANGES: Record<Exclude<Range, 'window'>, number> = { '5h': 5 * HOUR, '24h': 24 * HOUR, '7d': 7 * 24 * HOUR, '30d': 30 * 24 * HOUR }
const RANGE_KEYS: Range[] = ['window', '5h', '24h', '7d', '30d']
const DAY = 24 * HOUR

/** The series of the history graphs: which field of a point, and of its reset. */
const SERIES = [
  { used: 1, reset: 4, ms: 5 * HOUR, label: 'fiveHour' },
  { used: 2, reset: 5, ms: 7 * 24 * HOUR, label: 'week' },
  { used: 3, reset: 6, ms: 7 * 24 * HOUR, label: 'model' },
] as const
type Series = (typeof SERIES)[number]

/** Points apart by more than this have a gap between them. */
const GAP = 2 * HISTORY_EVERY + MINUTE

/** Runs of [ms, value] with no gap inside; a fall of more than `drop` also starts a run (a reset). */
export function runs(points: readonly Point[], value: (p: Point) => number | null, drop = Infinity): [number, number][][] {
  const out: [number, number][][] = []
  let run: [number, number][] = []
  let lastT = -Infinity
  let lastV = 0
  for (const p of points) {
    const v = value(p)
    const t = p[0] * MINUTE
    if (v === null) {
      if (run.length > 0) out.push(run)
      run = []
      continue
    }
    if (run.length > 0 && (t - lastT > GAP || lastV - v > drop)) {
      out.push(run)
      run = []
    }
    run.push([t, v])
    lastT = t
    lastV = v
  }
  if (run.length > 0) out.push(run)
  return out
}

/** The time span a graph shows: the chosen range up to now, or the series' window from its last reset to its next. */
export type Span = { from: number; to: number }
export function spanOf(points: readonly Point[], series: Series, r: Range, now: number): Span {
  if (r !== 'window') return { from: now - RANGES[r], to: now }
  const latest = [...points].reverse().find(p => p[series.reset] !== null)
  const reset = latest ? latest[series.reset]! * MINUTE : null
  // a reset already past means a window not used since: show the span up to now
  if (reset === null || reset <= now) return { from: now - series.ms, to: now }
  return { from: reset - series.ms, to: reset }
}

type Bucket = '10m' | '30m' | '1h' | '6h' | '1d'
const BUCKET_MS: Record<Bucket, number> = { '10m': 10 * MINUTE, '30m': 30 * MINUTE, '1h': HOUR, '6h': 6 * HOUR, '1d': DAY }
/** The slot a bar covers: about 24 to 30 bars over the span. */
function bucketOf(span: Span): Bucket {
  const length = span.to - span.from
  if (length <= 6 * HOUR) return '10m'
  if (length <= 2 * DAY) return '1h'
  if (length <= 8 * DAY) return '6h'
  return '1d'
}

/** What was used in each slot: the rise between points, a reset counting what came after it. */
export function usedPerSlot(points: readonly Point[], used: 1 | 2 | 3, span: Span, slot: number): number[] {
  const out = Array.from({ length: Math.ceil((span.to - span.from) / slot) }, () => 0)
  let last: [number, number] | null = null
  for (const p of points) {
    const v = p[used]
    const t = p[0] * MINUTE
    if (v === null) {
      last = null
      continue
    }
    if (last !== null && t - last[0] <= GAP) {
      // a fall of more than a point is a reset; a smaller one is rounding
      const rise = v >= last[1] ? v - last[1] : last[1] - v > 1 ? v : 0
      const i = Math.floor((t - span.from) / slot)
      if (i >= 0 && i < out.length) out[i]! += rise
    }
    last = [t, v]
  }
  return out
}

/** The local hour or day starts within the span: where the faint lines go. */
export function ticks(span: Span): number[] {
  const out: number[] = []
  const isDaily = span.to - span.from > 2 * DAY
  const d = new Date(span.from)
  if (isDaily) d.setHours(0, 0, 0, 0)
  else d.setMinutes(0, 0, 0)
  for (let guard = 0; guard < 400; guard++) {
    if (isDaily) d.setDate(d.getDate() + 1)
    else d.setHours(d.getHours() + 1)
    if (d.getTime() >= span.to) break
    out.push(d.getTime())
  }
  return out
}

function timeLabel(ms: number, span: Span): string {
  const d = new Date(ms)
  return span.to - span.from <= 2 * DAY ? `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` : `${d.getMonth() + 1}/${d.getDate()}`
}

/** A label's width at font size 10, roughly. */
const labelWidth = (text: string) => text.length * 6

/**
 * The time labels under a graph: the full time at both ends, and under each
 * hour or day line its hour or day alone, where it does not touch another.
 */
export function axisLabels(span: Span, left: number, right: number): { x: number; text: string; anchor: 'start' | 'middle' | 'end' }[] {
  const first = timeLabel(span.from, span)
  const last = timeLabel(span.to, span)
  const isDaily = span.to - span.from > 2 * DAY
  const out: { x: number; text: string; anchor: 'start' | 'middle' | 'end' }[] = [{ x: left, text: first, anchor: 'start' }]
  let edge = left + labelWidth(first)
  const stop = right - labelWidth(last)
  for (const t of ticks(span)) {
    const d = new Date(t)
    const text = String(isDaily ? d.getDate() : d.getHours())
    const x = left + ((t - span.from) / (span.to - span.from)) * (right - left)
    const half = labelWidth(text) / 2
    if (x - half < edge + 4 || x + half > stop - 4) continue
    out.push({ x, text, anchor: 'middle' })
    edge = x + half
  }
  out.push({ x: right, text: last, anchor: 'end' })
  return out
}

/** The windows the points saw, by their reset times (ms), a few minutes' drift merged. */
function resetsOf(points: readonly Point[], reset: 4 | 5 | 6): number[] {
  const all = [...new Set(points.map(p => p[reset]).filter((v): v is number => v !== null))].sort((a, b) => a - b)
  const out: number[] = []
  for (const r of all) if (out.length === 0 || r - out[out.length - 1]! > 10) out.push(r)
  return out.map(r => r * MINUTE)
}

/**
 * A history graph, 0 to 100%: the used share as a line, the even pace of each
 * window (its start to its reset) dotted, what was used in each slot as bars
 * on their own scale, and a faint line at each hour or day.
 */
export function historySvg(points: readonly Point[], series: Series, r: Range, now: number, width = 320): string {
  const height = 84
  const left = 30
  const right = width - 6
  const top = 6
  const bottom = 66
  const span = spanOf(points, series, r, now)
  const length = span.to - span.from
  const x = (t: number) => left + ((clamp(t, span.from, span.to) - span.from) / length) * (right - left)
  const y = (v: number) => bottom - (clamp(v, 0, 100) / 100) * (bottom - top)
  const inRange = points.filter(p => p[0] * MINUTE >= span.from - GAP && p[0] * MINUTE <= span.to)
  const line = (run: [number, number][]) => run.map(([t, v]) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="sans-serif" font-size="10" fill="#b4b4b4">`,
    `<rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" fill="#80808018"/>`,
  ]
  for (const t of ticks(span)) out.push(`<line x1="${x(t).toFixed(1)}" y1="${top}" x2="${x(t).toFixed(1)}" y2="${bottom}" stroke="#80808030"/>`)
  out.push(
    `<line x1="${left}" y1="${y(50)}" x2="${right}" y2="${y(50)}" stroke="#80808040"/>`,
    `<line x1="${left}" y1="${y(100)}" x2="${right}" y2="${y(100)}" stroke="#d0505080"/>`,
    `<text x="${left - 4}" y="${y(100) + 4}" text-anchor="end">100</text>`,
    `<text x="${left - 4}" y="${y(50) + 4}" text-anchor="end">50</text>`,
    `<text x="${left - 4}" y="${y(0) + 4}" text-anchor="end">0</text>`,
  )
  for (const label of axisLabels(span, left, right)) {
    out.push(`<text x="${label.x.toFixed(1)}" y="${height - 4}" text-anchor="${label.anchor}">${label.text}</text>`)
  }
  // bars: their own scale, the taller of the tallest bar and the even pace at
  // 40% of the plot; the even pace per slot dashed across them
  const bucket = bucketOf(span)
  const slot = BUCKET_MS[bucket]
  const slots = usedPerSlot(points, series.used, span, slot)
  const tallest = Math.max(...slots)
  const evenPerSlot = (slot / series.ms) * 100
  const scale = Math.max(tallest, evenPerSlot)
  const barTop = (bottom - top) * 0.4
  slots.forEach((v, i) => {
    if (v <= 0) return
    const x0 = x(span.from + i * slot)
    const x1 = x(span.from + (i + 1) * slot)
    const tall = (v / scale) * barTop
    out.push(`<rect x="${(x0 + 0.5).toFixed(1)}" y="${(bottom - tall).toFixed(1)}" width="${Math.max(1, x1 - x0 - 1).toFixed(1)}" height="${tall.toFixed(1)}" fill="#4a90d9" fill-opacity="0.35"/>`)
  })
  const evenY = bottom - (evenPerSlot / scale) * barTop
  out.push(`<line x1="${left}" y1="${evenY.toFixed(1)}" x2="${right}" y2="${evenY.toFixed(1)}" stroke="#e0a030" stroke-opacity="0.7" stroke-dasharray="2 3"/>`)
  out.push(`<text x="${right - 2}" y="${top + 10}" text-anchor="end">${T.barsLabel(tallest.toFixed(1), evenPerSlot.toFixed(1), T.buckets[bucket])}</text>`)
  // the even pace of each window: a straight line from its start (0%) to its reset (100%)
  for (const reset of resetsOf(points, series.reset)) {
    const start = reset - series.ms
    const a = Math.max(start, span.from)
    const b = Math.min(reset, span.to)
    if (b <= a) continue
    const pct = (t: number) => ((t - start) / series.ms) * 100
    out.push(`<line x1="${x(a).toFixed(1)}" y1="${y(pct(a)).toFixed(1)}" x2="${x(b).toFixed(1)}" y2="${y(pct(b)).toFixed(1)}" stroke="#e0a030" stroke-width="1.5" stroke-dasharray="3 3"/>`)
  }
  // now, inside a window that runs on past it
  if (now > span.from && now < span.to) out.push(`<line x1="${x(now).toFixed(1)}" y1="${top}" x2="${x(now).toFixed(1)}" y2="${bottom}" stroke="#b4b4b480"/>`)
  for (const run of runs(inRange, p => p[series.used])) {
    if (run.length === 1) {
      const [t, v] = run[0]!
      out.push(`<circle cx="${x(t).toFixed(1)}" cy="${y(v).toFixed(1)}" r="1.5" fill="#4a90d9"/>`)
    } else {
      out.push(`<polyline points="${line(run)}" fill="none" stroke="#4a90d9" stroke-width="2"/>`)
    }
  }
  out.push('</svg>')
  return out.join('')
}

/** The same as one row of block characters: the highest share in each cell, a space where nothing was recorded. */
export function sparkline(points: readonly Point[], used: 1 | 2 | 3, span: Span, cells = 40): string {
  const blocks = '▁▂▃▄▅▆▇█'
  const length = span.to - span.from
  const top: (number | null)[] = Array.from({ length: cells }, () => null)
  for (const p of points) {
    const v = p[used]
    const i = Math.floor(((p[0] * MINUTE - span.from) / length) * cells)
    if (v === null || i < 0 || i >= cells) continue
    top[i] = Math.max(top[i] ?? 0, v)
  }
  return top.map(v => (v === null ? ' ' : blocks[Math.min(7, Math.floor((clamp(v, 0, 100) / 100) * 8))])).join('')
}

function dateLabel(ms: number): string {
  const d = new Date(ms)
  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** The details, unfolded under the meters: the history of each window over the chosen range. */
async function detailSection($: EngineInterface, e: Parameters<EngineInterface['ui']['resolve']>[0], isGraphic: boolean, svgWidth: number, columns: number) {
  const table = $.ui.resolve(e)
  const { Box, Text, Button } = table
  const Svg = 'Svg' in table ? table.Svg : undefined
  const now = await $.clock.now()
  const r = await read($, range)
  const points = savedHistory(await storeGet($, STORE_HISTORY))
  const shown = await read($, parts)
  const head = (
    <Box flexDirection="row" gap={1}>
      {RANGE_KEYS.map(k => (
        <Button key={`range-${k}`} label={T.ranges[k]} variant={k === r ? 'primary' : undefined} onPress={() => update($, range, () => k)} />
      ))}
    </Box>
  )
  const inSpan = (series: Series) => {
    const span = spanOf(points, series, r, now)
    return points.filter(p => p[0] * MINUTE >= span.from && p[0] * MINUTE <= span.to && p[series.used] !== null)
  }
  if (SERIES.every(series => inSpan(series).length === 0)) {
    return (
      <Box flexDirection="column" gap={1}>
        {head}
        <Text bold>{T.historyTitle}</Text>
        <Text dimColor>{T.noHistory}</Text>
      </Box>
    )
  }
  const modelName = [...(await read($, scoped))][0]?.model ?? 'Fable'
  const graphs = []
  for (const series of SERIES) {
    const inRange = inSpan(series)
    if (inRange.length === 0) continue
    if (series.label === 'model' && !shown.model) continue
    const label = series.label === 'model' ? modelName : T[series.label]
    const latest = inRange[inRange.length - 1]
    graphs.push(
      <Box flexDirection="column">
        <Text>
          <Text bold>{label}</Text>
          <Text dimColor>  {T.usedLine} {latest ? usedPct(latest[series.used] ?? 0) : '-'}</Text>
        </Text>
        {isGraphic && Svg ? (
          <Svg source={historySvg(points, series, r, now, svgWidth)} width={svgWidth} height={84} alt={`${label} ${T.historyTitle} ${T.ranges[r]}`} />
        ) : (
          <Text>{sparkline(points, series.used, spanOf(points, series, r, now), clamp(columns - 2, 10, 120))}</Text>
        )}
      </Box>,
    )
  }
  return (
    <Box flexDirection="column" gap={1}>
      {head}
      <Text bold>{T.historyTitle}  <Text dimColor>{T.ranges[r]}</Text></Text>
      {graphs}
      <Text dimColor>{T.historyNote(points.length, dateLabel(points[0]![0] * MINUTE))}</Text>
    </Box>
  )
}

// --- the pane in every chat: `/usage-pace open|close` sets it for every chat, new ones too ---
const STORE_PANE = 'pane'
// when this chat last took the setting (module state: a reload takes it again)
let paneTakenAt = -1

/** The pane setting every chat was told, if any. */
async function savedPane($: EngineInterface): Promise<{ isOpen: boolean; at: number } | null> {
  let v: unknown
  try {
    v = await $.store.get(STORE_PANE)
  } catch {}
  const p = v as { isOpen?: unknown; at?: unknown } | null | undefined
  return typeof p?.isOpen === 'boolean' && typeof p.at === 'number' ? { isOpen: p.isOpen, at: p.at } : null
}

/** Opens or closes this chat's pane when the setting for every chat changed since this chat last looked. */
async function followPane($: EngineInterface): Promise<void> {
  const p = await savedPane($)
  if (!p || p.at <= paneTakenAt) return
  paneTakenAt = p.at
  const isOpen = (await $.ui.panes()).some(pane => pane.id === PANE)
  if (p.isOpen && !isOpen) await $.ui.open({ id: PANE, title: T.title })
  if (!p.isOpen && isOpen) await $.ui.close({ id: PANE })
}

async function setPaneEverywhere($: EngineInterface, isOpen: boolean): Promise<string> {
  try {
    await $.store.set(STORE_PANE, { isOpen, at: await $.clock.now() })
  } catch {}
  paneTakenAt = -1
  await followPane($)
  return isOpen ? T.openedAll : T.closedAll
}

// a pane asked for while no screen could draw it: opened when one attaches
let isOpenPending = false

/** The meters as text under a note, for a screen the pane does not reach. */
async function asText($: EngineInterface, note: string): Promise<string> {
  await refresh($)
  return `${note}\n\n${nowText(await currentPaces($), await read($, context), await $.clock.now(), await read($, stale))}`
}

/**
 * `/usage-pace` bare: opens or closes the pane. With no screen to draw it the meters come as text and
 * the pane opens once one attaches; typed through Remote Control (`fromRemote`) it never closes the pane
 * another screen shows, and the meters come as text too, since that client may draw no pane.
 */
export async function togglePane($: EngineInterface, fromRemote: boolean): Promise<string> {
  if ((await $.session.surfaces()).length === 0) {
    isOpenPending = true
    return asText($, T.noSurface)
  }
  // a pane waiting undrawn is not shown anywhere: asked again, it is opened, not closed
  const pane = (await $.ui.panes()).find(p => p.id === PANE)
  if (pane?.isPlaced) {
    if (fromRemote) return asText($, T.paneElsewhere)
    await $.ui.close({ id: PANE })
    isOpenPending = false
    return T.closed
  }
  const opened = await $.ui.open({ id: PANE, title: T.title })
  if (opened.isPlaced) {
    isOpenPending = false
    return fromRemote ? asText($, T.opened) : T.opened
  }
  isOpenPending = true
  return asText($, T.notOpened(opened.reason))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    setLanguage(await detectLanguage($))
    await $.command.register({
      name: 'usage-pace',
      description: T.description,
      argumentHint: '[pace|context|line|clock|model|all] [on|off|tiny] | status | now | open | close | expand | collapse',
    })
    const saved = await storeGet($, STORE_PARTS)
    const restored = savedParts(saved)
    if (restored) await update($, parts, () => restored)
    await refresh($)
    await pullDetail($)
    $.clock.every(MINUTE, async () => {
      await pullDetail($)
      await followPane($)
      await refresh($)
      await recordHistory($)
      await update($, tick, n => n + 1)
    })
    const shown = await read($, parts)
    const pane = await savedPane($)
    if (pane) paneTakenAt = pane.at
    if (pane ? pane.isOpen : shown.pace || shown.context) void $.ui.open({ id: PANE, title: T.title })
    return next(e)
  })

  on('command.run', { command: 'usage-pace' }, async ($, e) => {
    const args = e.args.trim()
    const current = await read($, parts)
    if (args === '') {
      return { text: await togglePane($, e.origin.kind === 'bridge') }
    }
    if (args === 'status') return { text: describe(current) }
    if (args === 'open' || args === 'close') return { text: await setPaneEverywhere($, args === 'open') }
    if (args === 'expand' || args === 'collapse') {
      const isOpen = args === 'expand'
      await storeSet($, STORE_DETAIL, { isOpen, at: await $.clock.now() })
      await pullDetail($)
      await update($, detailOpen, () => isOpen)
      return { text: isOpen ? T.expanded : T.collapsed }
    }
    if (args === 'now') {
      await refresh($)
      return { text: nowText(await currentPaces($), await read($, context), await $.clock.now(), await read($, stale)) }
    }
    const next = applyArgs(current, args)
    if (typeof next === 'string') return { text: next }
    await update($, parts, () => next)
    await storeSet($, STORE_PARTS, next)
    await setPaneShown($, next)
    await refreshScoped($)
    await drawStatus($)
    return { text: describe(next) }
  })

  on('session.attach', async ($, e, next) => {
    const done = await next(e)
    if (isOpenPending) {
      const opened = await $.ui.open({ id: PANE, title: T.title }).catch(() => undefined)
      if (opened?.isPlaced) isOpenPending = false
    }
    return done
  })

  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length > 0) await takeLimits($, e.rateLimits, await $.clock.now())
    await update($, context, prev => withCompactWindow(e.context, prev))
    await drawStatus($)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    isScopedDirty = true
    // the turn's responses carried this chat's reading: it is as of now
    const usage = await $.session.usage()
    if (usage.rateLimits.length > 0) await takeLimits($, usage.rateLimits, await $.clock.now())
    await refresh($)
    return done
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const table = $.ui.resolve(e)
    const { Box, Text, Button } = table
    const Svg = 'Svg' in table ? table.Svg : undefined
    await read($, tick)
    const shown = await read($, parts)
    const isGraphic = e.surface !== 'terminal' && Svg !== undefined
    const svgWidth = svgWidthOf(e.props.bodyColumns)
    const isDetailOpen = await read($, detailOpen)
    const toDetail = (
      <Button key="detail" plain onPress={() => update($, detailOpen, open => !open)}>
        {isDetailOpen ? '▼' : '▶'} {T.detail}
      </Button>
    )
    const sections = []
    // A wide pane (one docked under the chat): the bars on the left and the graphs on the right while the
    // details are unfolded, else the bars side by side; a narrow one stacks everything.
    const meters = []
    const paces = shown.pace ? await currentPaces($) : []
    const meterCount = (shown.pace ? Math.max(1, paces.length) : 0) + (shown.context ? 1 : 0)
    const columns = e.props.bodyColumns
    const split = meterCount > 0 && isDetailOpen ? splitColumns(columns) : null
    const across = split === null ? metersAcross(columns, meterCount) : 1
    const cellColumns = split !== null ? split.bars : across > 1 ? Math.floor((columns - METER_GAP * (across - 1)) / across) : columns
    const meterWidth = svgWidthOf(cellColumns)

    if (shown.pace) {
      const isStale = await read($, stale)
      if (paces.length === 0) {
        meters.push(<Text dimColor>{T.noUsage}</Text>)
      } else {
        for (const p of paces) {
          meters.push(
            <Box flexDirection="column">
              <Text>
                <Text bold>{p.label}{shown.clock ? T.resetClock(resetClock(p)) : ''} {usedPct(p.used)}</Text>
                <Text dimColor>  {T.untilReset} {duration(p.remainingMs)}{isStale ? `  (${T.staleValue})` : ''}</Text>
              </Text>
              {isGraphic && Svg ? (
                <Svg source={meterSvg(p, meterWidth)} width={meterWidth} height={58} alt={`${p.label} ${T.used} ${usedPct(p.used)}, ${T.elapsedShort} ${pct(p.elapsed)}`} />
              ) : (
                <Text>
                  {textBar(p.used)} <Text dimColor>{T.elapsedShort} {pct(p.elapsed)} / {T.projectedShort} {p.projected === null ? '-' : pct(p.projected)}</Text>
                </Text>
              )}
              {p.note && <Text color={p.used >= 100 ? 'red' : 'yellow'}>{p.note}</Text>}
            </Box>,
          )
        }
      }
    }

    if (shown.context) {
      const c = await read($, context)
      const percent = contextPercent(c)
      if (percent === null || c.tokens === undefined) {
        meters.push(<Text dimColor>{T.noContext}</Text>)
      } else {
        const level = contextLevel(percent)
        meters.push(
          <Box flexDirection="column" marginTop={across > 1 ? undefined : 'sm'}>
            <Text>
              <Text bold color={level.text}>{T.context} {percent}% {T.used}</Text>
              <Text dimColor>  {tokens(c.tokens)} / {tokens(contextSize(c), true)}</Text>
            </Text>
            {isGraphic && Svg ? (
              <Svg source={contextSvg(percent, meterWidth)} width={meterWidth} height={14} alt={`${T.context} ${percent}% ${T.used}`} />
            ) : (
              <Text color={level.text}>{textBar(percent)}</Text>
            )}
            <Box marginTop="sm" flexDirection="row" gap={1}>
              <Button key="compact" label="compact" onPress={() => compactNow($)} />
            </Box>
          </Box>,
        )
      }
    }

    if (across > 1) {
      sections.push(
        <Box flexDirection="row" flexWrap="wrap" columnGap={METER_GAP} rowGap={1}>
          {meters.map(m => (
            <Box flexDirection="column" width={cellColumns}>
              {m}
            </Box>
          ))}
        </Box>,
      )
    } else {
      sections.push(...meters)
    }
    if (split !== null) {
      const graphs = await detailSection($, e, isGraphic, svgWidthOf(split.graphs), split.graphs)
      return (
        <Box flexDirection="row" columnGap={METER_GAP}>
          <Box flexDirection="column" gap={1} width={split.bars} flexShrink={0}>
            {sections}
            <Box>{toDetail}</Box>
          </Box>
          <Box flexDirection="column" width={split.graphs}>
            {graphs}
          </Box>
        </Box>
      )
    }
    sections.push(<Box>{toDetail}</Box>)
    if (isDetailOpen) sections.push(await detailSection($, e, isGraphic, svgWidth, columns))
    if (sections.length === 1 && !shown.pace && !shown.context) {
      return (
        <Box flexDirection="column" gap={1}>
          <Text dimColor>{T.nothing}</Text>
          {sections}
        </Box>
      )
    }
    return (
      <Box flexDirection="column" gap={1}>
        {sections}
      </Box>
    )
  })
}
