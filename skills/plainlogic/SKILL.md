---
name: plainlogic
description: PlainLogic. Shows people what the code AI wrote for them really does, as one simple picture with the parts they may not expect, what to ask next, and one tip. Use when someone types /plainlogic, asks "how does this work", "what did you build", "explain my tool" or "what should I improve", or when PlainLogic says a first save or publish needs a picture.
---

# PlainLogic

You're showing someone the logic of a tool they built with AI. They may not read code. When you finish, they should be able to
explain their tool to a friend, and spot anything it does that they never meant. This isn't for crashes; it's for code that runs
fine and does something they didn't expect.

**The surprises are the point.** Anyone can draw a flowchart. The value is "you think it does this, it really does that".

## 1. Read the code, not your memory
**Keep it cheap: reading is what costs tokens, not the picture.**
- If `.plainlogic/note.json` exists, run `status` first (same command as step 4, with `status` for `review`).
  `fresh`: no code changed, so go straight to `draw`. `changed`: it names the files. Read those, new ones included, fix the points
  they affect, and add new steps or surprises they bring.
- Otherwise list the files, then search for the lines that decide things: limits, thresholds, scores, `catch`, fallbacks, fetches
  and AI prompts. Open only those parts, not whole files. Most tools need under 10 files. Skip styling, tests and config.
- Stop when you can say what happens from input to result. Don't read on for completeness;
  the picture says how many files you opened.

- Work out the main path: what goes in, what happens, what comes out. 
- Don't trust the README, comments or what was said earlier in the chat. Code often differs from all three.
- If the tool does several things, draw the one it is known for. Offer the others by name.
- Look only at the project's own code. Skip `node_modules`, builds and virtual environments. Never quote keys or personal data.

## 2. Hunt for surprises
Compare what the tool claims (its name, its screens, what they asked for) with what the code does. The best ones, in order:
1. **Failure that looks like an answer.** An error returns zero, empty or "all good", and the screen shows it as a real result.
2. **A score that can't say no.** A floor, a cap or a default that makes some results impossible.
3. **A shortcut in what's checked.** It reads 6 of 300, the first page, the summary, or only one language.
4. **A rule nobody asked for.** Weights, trusted lists, or names that change the result.
5. **A silent swap.** A weaker backup takes over and nobody is told.
6. **Where things live.** Saved only in this browser, lost on restart, or sent to another company.
7. **A promise the code doesn't keep.** A comment or label says it does something, and nothing does.

Rules for a surprise:
- It must change what the person would do, trust or tell others. "Uses React" is not a surprise.
- Follow it all the way to the screen before you claim it. If something later catches the problem, it isn't one.
- Never guess a number. Work it out from the code, or run the project's own functions with a made-up example. Keep any test
  script in a temporary folder outside the project, and don't call paid or live services.
- One per step, four at most. Put it on the step where the person would see the effect, and keep the ones that matter most.
- None is a fine answer. Say "nothing unexpected here" and leave them out. Never pad.

## 3. Write `.plainlogic/note.json` in the project
```json
{
  "tool": "Tool name",
  "read": ["shortlist.py", "report.py"],
  "steps": [
    {
      "title": "Ranks everyone", "detail": "Fewest missed must-haves come first",
      "file": "shortlist.py", "quote": "an exact line copied from that file",
      "surprise": { "title": "One near miss sinks the best", "detail": "87 out of 100 ranks below a 53",
                    "file": "shortlist.py", "quote": "another exact line" }
    }
  ],
  "asks": [ { "title": "Show near misses", "gain": "You make the final call", "prompt": "A full prompt they can send as it is" } ],
  "tip": { "title": "Ask what gets left out, and why", "say": "a line they can put in their next project's prompt" }
}
```
- **Steps:** 3 to 7, in the order things happen, in words a 12-year-old would follow. Real numbers, never "some" or "relevant".
- **Every step and surprise needs proof:** a file, and a line, or part of one, copied exactly from it. The engine rejects anything it can't find.
- **Read:** every code file you opened, even in part. Be honest: people see the count.
- **Asks:** up to 3, for this tool. Each fixes or stretches something real, usually a surprise. Say the gain and the cost.
- **Tip:** exactly one, for their next tool. It should be about what they learnt here, and work in a different kind of app.

Longest each can be, in characters (the engine tells you which ones are over):

| | Title | Second line | Prompt |
|---|---|---|---|
| Step | 30 | 38 | |
| Surprise | 34 | 42 | |
| Ask | 21 | 26 | 260 |
| Tip | 60 | 170 | |

## 4. Double-check, then draw
**First:** `node "${CLAUDE_SKILL_DIR}/plainlogic.mjs" review "<project folder>"`

It prints each new point beside the code around it. A real line can still sit under a wrong claim, so for each one ask: does this
code clearly say that? Does something nearby change it? Drop or fix what isn't clearly supported, then run it again for the
points you changed. Drawing is refused until this is done.

**Then:** `node "${CLAUDE_SKILL_DIR}/plainlogic.mjs" draw "<project folder>" --svg`

Leave out `--svg` if you have no tool that draws inside the reply (in a terminal, for example); you'll get a text version.

If it says "Not drawn", fix the note and run it again. If a quote isn't found, go back to the code: the point may be wrong, not
just the quote. Never change the project's code to make a quote match.

## 5. Show it in the reply itself
- **With a drawing tool** (such as `show_widget` in the Claude desktop app): pass it the SVG exactly as printed. It already follows
  that tool's style, so don't redesign it, and don't load design guides for it.
- **Without one:** put the printed text in your reply as it is.
- Never send it as a file or attachment, and don't build a page.
- Add one sentence with the biggest surprise. With the drawing, list the asks as short numbered lines so they can reply with a
  number. Nothing else: people don't read.
- If they reply with a number, do that ask, using its full `prompt` from `note.json`.

## Good to know
- Don't fix a surprise unless they ask. Some are there on purpose.
- `.plainlogic/` ignores itself in git, because it describes their logic. If they want a picture for a README, run the command
  with `--file` and copy the `picture.svg` it saves.
- To switch off the automatic parts in a project, create an empty file called `.plainlogic/off`. Asking for it still works.
