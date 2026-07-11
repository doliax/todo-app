# AGENTS.md

Agent instructions for this repository live in a single document: **[CLAUDE.md](CLAUDE.md)**. It applies to any coding agent (Claude Code, Codex, etc.) — read it before making changes; do not duplicate its content here, so there is only one source of truth.

Quick pointers:

- Verification workflow: implement → `npm run verify` → run the E2E driver (`node .claude/skills/run-pisos-app/driver.mjs`, see `.claude/skills/run-pisos-app/SKILL.md`) → review the diff → commit.
- Shared API types live in the `contracts/` workspace (`@pisos-valencia/contracts`, type-only imports).
