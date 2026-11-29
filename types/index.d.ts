/** `model`: the model of a per-model weekly window (`seven_day_model`), e.g. "Fable". */
export type Limit = { kind: string; percentUsed: number; resetsAt?: string; model?: string }

/** The per-model weekly windows the usage endpoint last answered, and when it was asked (epoch ms). */
export type Scoped = { at: number; limits: Limit[] }

/** The live context window: `tokens` absent before the first response of the chat. */
export type Context = { tokens?: number; window: number; percent?: number }

/** Which parts are shown: the usage meters, the context meter, the status line; `tiny` packs the status line; `clock` adds the reset time to the meter headings; `model` adds the per-model weekly windows (Fable). */
export type Parts = { pace: boolean; context: boolean; line: boolean; tiny: boolean; clock: boolean; model: boolean }

/**
 * One point of the usage history, every 5 minutes: [minutes since the epoch, 5-hour %, weekly %,
 * per-model weekly %, the 5-hour reset and the weekly reset in minutes]; null where a window had no reading.
 */
export type Point = [number, number | null, number | null, number | null, number | null, number | null, number | null]

/** The pane's page: the meters, or the details (the history graphs). */

/** How far back the history graphs reach. */
/** The details page's span: from the last reset to the next ('window'), or back from now. */
export type Range = 'window' | '5h' | '24h' | '7d' | '30d'

declare module 'claude-code' {
  interface PluginState {
    'usage-pace': {
      limits: Shaped<Limit[]>
      /** true while `limits` is the last reading saved by any chat, not one of this chat. */
      stale: boolean
      /** The per-model weekly windows (Fable), from the usage endpoint. */
      scoped: Shaped<Limit[]>
      context: Shaped<Context>
      parts: Shaped<Parts>
      tick: number
      /** Whether the details are unfolded under the meters. */
      detailOpen: boolean
      range: Range
      /** When this chat's own reading came with a response, epoch ms; 0 before the first. */
      ownAt: number
    }
  }
}
