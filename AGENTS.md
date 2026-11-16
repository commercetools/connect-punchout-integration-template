# AGENTS.md

Template Connect connector between a PunchOut gateway and a merchant's B2B site for PunchOut, implemented against a mock punchout gateway. The service is `punchout/`; run every command from there.

## Commands

- `npm run dev`, `npm test`, `npm run typecheck`, `npm run lint`. The last three must pass; `npm run lint:fix` formats.
- One test: `npx vitest run tests/<path>.test.ts`. Tools tests: `node --test ../tools/tests/<commands|helpers>/<name>.test.ts`; every tools command is a script in `tools/package.json`.

## Rules

- `src/core/` comes from the connector template and is replaced whole on upgrades: it imports nothing outside it.
- "Merchant" in `core/`; the gateway's own vocabulary only inside `punchout-gateway/`, where the DTOs follow the gateway's API.
- Throw `AppError` subclasses; `privateFields` are logged, never answered. Never log or return credentials.
