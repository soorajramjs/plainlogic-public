<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
    <img src="docs/assets/banner-light.svg" alt="PlainLogic: see what the code AI wrote for you really does" width="100%">
  </picture>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0f6e56?style=flat-square" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/status-first%20version-1d2b2f?style=flat-square" alt="Status: first version">
  <img src="https://img.shields.io/badge/works%20in-Claude%20Code-854f0b?style=flat-square" alt="Works in Claude Code">
  <img src="https://img.shields.io/badge/extra%20AI%20key-no-854f0b?style=flat-square" alt="Extra AI key: no">
</p>

<p align="center">
  <b>Make your vibe coded tools work harder.</b><br>
  See what the AI really built, what it decided without telling you, and what to ask for next.
</p>

<p align="center">
  <a href="#the-problem">The problem</a> ·
  <a href="#an-example">Example</a> ·
  <a href="#what-you-get">What you get</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#run-it">Run it</a>
</p>

<br>

## The problem

**You can now build a tool without knowing how it works. I was doing exactly that.**

I'd prompt, Claude would code, and the tool would work. But ask me how it worked, and I couldn't explain the logic.

**You ask in one line. The code needs a lot more than one line of decisions.**

Say you ask for an app that tells you when a price drops. How often should it look? A drop compared to what? Does ₹1 count? You
didn't say, so the AI decides. It has to. Then it hands you something that looks finished.

A crash tells you something is wrong. **A decision you didn't know about tells you nothing.** The tool runs, the answer looks right,
and you act on it.

That leaves you stuck in four ways. I was:

| | |
|---|---|
| **I couldn't explain it** | Someone asks "how does it work?", and there's no real answer |
| **I couldn't tell if it was right** | It works, but is it doing what you meant? You can't check logic you can't see |
| **I couldn't make it better** | You can't ask to change a rule you don't know is there |
| **I wasn't learning** | If you never see the logic, the tool you just built teaches you nothing for the next one |

### What changed for me

**Once I knew the logic, I could do a better job, and build a better tool.** I could see what it had assumed, and ask for exactly
what I wanted instead.

And along the way, the little things I learnt kept piling up. Slowly, I started becoming a little better at code too.

That's why I made PlainLogic. You don't have to learn to code first. You just have to see what your own tool is doing.

## What is this

A Claude Code skill for people who vibe code.

Ask **"how does this tool work?"** and it shows you, in one simple picture, right inside the reply:

- **What your tool really does,** step by step, in plain words
- **What you may not expect,** in amber
- **What to ask next,** as prompts you can send
- **One tip** to carry into your next tool

It isn't for finding crashes. It's for code that runs fine and does something you didn't expect.

## An example

> "make me an app that tells me when a product's price drops"

It works. You add a link, and it alerts you when the price goes down. Here's what it's really doing:

<p align="center">
  <img src="examples/price-tracker/picture.svg" alt="The price tracker in 4 steps. It checks once a day, so it misses short sales. It compares with the last price it saw, so it falls for fake sales. It alerts for any drop, even 1 rupee. Three prompts fix these." width="680">
</p>

**Amber shows where the logic falls short. Green lets you tweak it.** One line each:

| What the AI picked | Where it falls short | Your tweak |
|---|---|---|
| Check **once a day**, at 9 AM | Misses a sale that runs from 8 to 11 PM | "Check every hour" |
| Compare with the **last price** | The shop raises ₹2,000 to ₹3,000, then "drops" it to ₹2,500. It calls that a deal | "Compare with the lowest price in 30 days" |
| Alert for **any drop** | You get a message for ₹1 | "Only alert me if it's at least 10% lower" |

### The same week, before and after

| | Real price | Before | After your tweaks |
|---|---|---|---|
| **Mon** | ₹2,000 | | |
| **Tue** | ₹1,999 | "Price drop!" *It's ₹1* | |
| **Wed** | ₹3,000 | | |
| **Thu** | ₹2,500 | "Price drop!" *It costs more than on Monday* | |
| **Fri, 8 PM** | **₹1,500 for 3 hours** | *Missed it* | **"Price drop!"** |

**Before: two useless alerts, and it missed the only real sale. After: one alert, the right one.**

Nothing was broken, so nothing told you. And you didn't need to write any code to fix it. You only needed to see what it had picked.

Next time you build anything that checks, compares or alerts, you'll say those numbers in your first prompt. **That's the part that
piles up.**

<sub>This small app and its prices were made up for the example. [Here's the code](examples/price-tracker). Run
<code>node examples/price-tracker/try-it.js</code> to see the same week, before and after.</sub>

## What you get

| | |
|---|---|
| **You can explain your tool** | 3 to 7 steps, in plain words, with the real numbers |
| **You see what the AI decided** | Shortcuts, limits and rules you never asked for |
| **Your tool gets better** | Up to 3 prompts, each with what you gain and what it costs |
| **You get better too** | One tip each time. Use it in your next tool's first prompt, and they add up |
| **It's all in the reply** | A simple picture in the Claude desktop app, plain text in a terminal. No files to open |

## How it works

```
your code  ──►  Claude reads the key parts and writes a short note
                              │
                              ▼
               a small script looks up every quoted line
                              │
            ┌─────────────────┴─────────────────┐
            ▼                                   ▼
     line isn't there                    all lines found
     nothing is drawn,                   Claude rereads each point beside
     Claude looks again                  its code, then the picture is drawn
```

1. **Claude reads the code,** not the README and not its memory of the chat.
2. **It compares** what the tool says it does with what it really does. The gaps become the amber boxes.
3. **A script with no AI checks the note.** A point without a real line of code behind it isn't drawn.
4. **Claude looks twice.** The script won't draw until every point has been reread beside its code.
5. **It remembers your code files.** If one is added, changed or removed later, it knows the picture is out of date.

### When it speaks up

With the plugin. As a plain skill, it mostly speaks when you ask.

| When | What you see |
|---|---|
| You're still building | Two prompts worth asking next, at the end of a reply |
| First save (commit), or you publish | The full picture |
| You save after the logic has changed | One line on what works differently now |
| You ask | The full picture |
| Fixing a bug, or changing colours and wording | Nothing |

It never holds up a save or a publish.

## Caveats

- **It can miss things.** An AI reads the code, so treat the picture as a good guide, not an audit or a security check.
- **It's Claude checking Claude.** Every point must quote a real line of your code, and Claude has to reread each one before
  anything is drawn. It can still be wrong.
- **It doesn't read everything.** To save tokens it opens the files that decide things. The picture tells you how many it opened.
- **It only sees saves and publishes Claude runs.** If you push from GitHub Desktop, ask for the picture yourself.
- **It uses some of your Claude usage.** Reading your code is the main cost. If nothing has changed since last time, it reuses the
  last picture.

## Run it

You need [Claude Code](https://claude.com/claude-code) and [Node.js](https://nodejs.org).

**As a skill:** copy the [`skills/plainlogic`](skills/plainlogic) folder into `~/.claude/skills/`. Then ask "how does this tool work?"
or type `/plainlogic`.

**With the automatic parts too** (what to ask next while you build, and a picture at the first save or publish), install it as a
plugin. In Claude Code, type these one at a time:

```
/plugin marketplace add soorajramjs/plainlogic-public
/plugin install plainlogic@plainlogic
```

More in the [setup guide](docs/setup.md).

## Files that matter

| File | What it does |
|---|---|
| [`skills/plainlogic/SKILL.md`](skills/plainlogic/SKILL.md) | How Claude reads the code and what counts as a surprise |
| [`skills/plainlogic/plainlogic.mjs`](skills/plainlogic/plainlogic.mjs) | Checks every quoted line, draws the picture, decides when to speak up |
| [`hooks/hooks.json`](hooks/hooks.json) | Connects it to Claude Code |
| [`tests/plainlogic.test.mjs`](tests/plainlogic.test.mjs) | `node --test` runs them |
| [`examples/`](examples) | The price tracker above, before and after |

## License

[MIT](LICENSE). Use it, change it, and tell me what it finds in yours.
