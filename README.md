# Plopp skills

Agent Skill `plopp` ([Agent Skills format](https://agentskills.io/specification)) that teaches agents to make apps for [Plopp](https://plopp.app): the bundle and manifest, the SDK, the Mac look, and the work loop with the `plopp` CLI.

- The app: free; downloads, bugs and ideas in [PloppHQ/plopp](https://github.com/PloppHQ/plopp)
- The CLI and the app format, with their source to read: [PloppHQ/cli](https://github.com/PloppHQ/cli)
- Docs: [plopp.app/docs](https://plopp.app/docs/)

## Layout

```
skills/plopp/
  SKILL.md                      the skill
  references/manifest.md        plopp.json keys, validate codes, JSON Schema
  references/sdk.md             window.plopp, localStorage, plopp.files
  references/examples/Tally.plppx     example: state in localStorage
  references/examples/Journal.plppx   example: plopp.files and a picked folder
scripts/check.mjs               checks the skill (frontmatter, references, examples)
```

## Install

The skill needs the `plopp` CLI on `PATH`: `curl -fsSL https://plopp.app/install | sh` or `brew install plopphq/tap/plopp`. The Plopp app also has it inside: `/Applications/Plopp.app/Contents/MacOS/plopp`.

With the [skills CLI](https://github.com/vercel-labs/skills):

```sh
npx skills add plopphq/skills                       # asks for the agents; installs into this project
npx skills add plopphq/skills -g -a claude-code -a codex -y   # for all projects, no questions
```

From a clone, with a symlink, so a `git pull` updates the skill:

- **Claude Code**, for all projects: `mkdir -p ~/.claude/skills && ln -s <clone>/skills/plopp ~/.claude/skills/plopp`. For one project: the same link in `<project>/.claude/skills/plopp`. Claude Code follows symlinked skill folders ([docs](https://code.claude.com/docs/en/skills)).
- **Codex**, for all projects: `mkdir -p ~/.agents/skills && ln -s <clone>/skills/plopp ~/.agents/skills/plopp`. For one repo: `<repo>/.agents/skills/plopp`. Codex follows symlinks and finds new skills without a restart; restart it if the skill does not show ([docs](https://learn.chatgpt.com/docs/build-skills)).

## Check

```sh
node scripts/check.mjs            # uses `plopp` on PATH
PLOPP_CLI=/path/to/plopp node scripts/check.mjs
```

It checks the `name` and `description` of every `SKILL.md`, that each `references/…` path named in `SKILL.md` exists, and that each example bundle passes `plopp validate` with no errors and no warnings. Exit 0 when all pass.

Every fact in the skill comes from the code in [PloppHQ/cli](https://github.com/PloppHQ/cli) (the SDK is in `kit/js/`) and from Plopp's behavior. When the SDK, the manifest or the CLI changes, the skill changes with it.

## License

The Plopp licence ([LICENSE](LICENSE)), the same as the app's: free to use for private and commercial work, and to give unchanged copies to others free of charge. You may not change it or sell it.
