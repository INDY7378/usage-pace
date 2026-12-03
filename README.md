# usage-pace

[日本語](README.ja.md)

A Claude Code mod that shows your plan's usage limits (5-hour, weekly, and the per-model weekly limit such as Max's Fable-only one) as meters, with the elapsed time and a pace projection.

![The usage-pace pane (Japanese)](docs/pane.png)

An English display is also available.

## What it shows
Four parts, each of which can be turned on or off.

**Usage pace (`pace`, in the pane)**
- The share used (whole percent) and the time left until the reset
- The reset time in local time beside each window's name: `5-hour (14:30) 7%`, `Weekly (Sat 9:00) 45%` (`clock`, on by default)
- `▼xx.x% elapsed` above the meter: how much of the window's time has passed (where usage would be at an even pace)
- `▲xx.x% projected` below the meter: the share used at the reset if the current pace goes on (at the right end when over 100%)
- When the projection is over 100%: "Reaches 100% xxh before the reset" (xxm for the 5-hour window)
- Each label sits on whichever side of its marker has room

**Per-model weekly (`model`, in the pane and the line, on by default)**
- The weekly limit of one model alone, such as Max's Fable-only limit, as a meter like the others: `Fable (Wed 12:00) 21%`
- In the line under the prompt it is `[F]` (the model's first letter)
- Claude Code does not hand this window to mods, so the mod asks the usage endpoint (`https://api.anthropic.com/api/oauth/usage`) itself, with the session's credential held by Claude Code (the mod never sees it): when a chat starts, and after a reply, at most once every 5 minutes, shared by every chat. Without a claude.ai sign-in (API key, Bedrock, Vertex, a gateway) nothing is asked and the gauge is not shown. `/usage-pace model off` stops the requests

**Context (`context`, in the pane)**
- `Context 42% used  84.2k / 200k` and a meter
- Yellow from 50%, orange from 70%, red from 85%
- The `compact` button below makes the same summary as `/compact` (after the reply, if one is in progress)

**Details (`▼ Details` at the bottom of the pane)**
- Graphs of the 5-hour, weekly and per-model weekly usage over time, over reset to reset / 5 hours / 24 hours / 7 days / 30 days. Reset to reset runs from the last reset to the next
- The line is the used share, the dotted line the elapsed share (an even pace from the window's start to its reset). Above the dotted line, the pace runs ahead
- Bars: what was used in each slot (10 minutes to a day). The dashed level line is what an even pace uses per slot; the top right gives the tallest bar and that even amount
- Faint vertical lines: each hour (each day over longer ranges)
- A point every 5 minutes, shared by every chat, kept for 60 days. Nothing is recorded while no chat is open, which shows as a gap
- `▼ Details` unfolds or folds them under the meters (unfolded at first)
- `/usage-pace expand` / `/usage-pace collapse` unfolds or folds the details in every open chat at once; new chats follow it

**The line under the prompt (`line`)**
- `[S] 32% 2h55m e: 76.8% , [W] 34% 5d19h e: 200.9% (-84h) , [F] 21% 15h e: 22.1% , [C] 42%`
- S is the 5-hour window, W the weekly one, F the Fable-only weekly one, C the context. `e` is the projection at the reset; the bracket says how many hours (minutes for the 5-hour window) before the reset the pace reaches 100%
- `/usage-pace line tiny` packs it: `[S]32%,2h55m,e:76.8%[W]34%,5d19h,e:200.9%(-84h)[F]21%,15h,e:22.1%[C]42%` (without the "last reading" tag). `line on` brings back the full line

The figures update when a reply from Claude arrives: the mod uses what Claude Code already receives; only the per-model weekly gauge makes a request of its own (see above). Only the elapsed share moves on its own, once a minute.

The usage shown is the newer of what this chat received and what any chat received last, so every chat shows the same figures. Another chat's figures are marked as the last reading. A window whose reset time has passed is left out. The context belongs to each chat, so it appears after the first reply.

## Language
Japanese and English. The mod follows Claude Code's `language` setting, or the system's language when that is not set; anything other than Japanese is shown in English.

## Usage
- `/usage-pace`: open or close the pane
- `/usage-pace <part> [on|off]`: show or hide a part; without on/off it flips
  - parts: `pace` (usage pace), `context` (context), `line` (the line under the prompt), `clock` (the reset time in the pane), `model` (the per-model weekly gauge), `all`
  - `line` also takes `tiny` (the packed line)
  - e.g. `/usage-pace line off`, `/usage-pace all on`
- `/usage-pace status`: the current settings
- `/usage-pace open` / `/usage-pace close`: open or close the pane in every open chat; new chats follow it
- `/usage-pace now`: the usage now (each window's used share, elapsed share, projection and time to reset, and the context) as text in the chat. It reads on screens that show no pane, such as the phone on Remote Control

The settings are shared by every chat and apply to the next chat you open. With both `pace` and `context` off, the pane does not open.

## Install
In Claude Code in a terminal:

```
/plugin install usage-pace --marketplace sand-jp/usage-pace
```

In the desktop app: + beside the prompt → Plugins → Add marketplace, enter `sand-jp/usage-pace` → Add plugin.

## License
MIT. You are free to use, modify and redistribute this; keep the copyright notice and the license text when you redistribute it.

## Use of AI
This mod was made with AI (Claude Code). Most of the code and text was written by the AI, then reviewed and adjusted by the author.
