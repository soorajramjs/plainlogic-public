# Setup

## Install
You need Claude Code and Node.js 18 or newer (`node --version` shows yours). There's nothing else to install and no extra AI key.

**As a skill:** copy the `skills/plainlogic` folder into `~/.claude/skills/`, or into `.claude/skills/` inside one project.
The command is `/plainlogic`.

**As a plugin,** which adds the automatic parts. The command is `/plainlogic:plainlogic`:

```
/plugin marketplace add soorajramjs/plainlogic-public
/plugin install plainlogic@plainlogic
```

Start a new session afterwards, so the "ask next" tips load.

## Try it from a folder
```
git clone https://github.com/soorajramjs/plainlogic-public
claude --plugin-dir ./plainlogic-public
```

## Where things are kept
The picture appears in the reply. A `.plainlogic` folder in your project keeps `note.json`: what Claude wrote, with the line of
code behind every point. It also keeps a fingerprint of your code files, to notice when they change. Git ignores this folder, because it describes your logic.

To get a picture for your own README, ask Claude to save one, or run `node skills/plainlogic/plainlogic.mjs draw <project> --file`.

## Turn it down
- **One project:** create an empty file called `.plainlogic/off`. The automatic parts stop, and the command still works.
- **Everywhere:** `/plugin disable plainlogic@plainlogic`, or delete the folder if you copied it as a skill.

## Check it yourself
```
node --test
node skills/plainlogic/plainlogic.mjs status <project>
node skills/plainlogic/plainlogic.mjs review <project>
node skills/plainlogic/plainlogic.mjs draw <project>
```
`status` says `none`, `fresh` or `changed`.

## What leaves your computer
The script sends nothing anywhere. Claude reads your code the way it does in any Claude Code session.
