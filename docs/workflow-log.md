# Build And GitHub Workflow Log

This file is intentionally included so you can analyze the end-to-end development workflow.

## Planned Workflow

1. Create issues for:
   - Project scaffold
   - Gameplay implementation
   - Tests and CI
2. Create a feature branch from `main`.
3. Implement the work in small commits.
4. Open a pull request linked to the issues.
5. Merge after checks pass.

## What Was Implemented In Code

- Node static server (`server.js`)
- Canvas game client (`public/game.js`, `public/styles.css`, `public/index.html`)
- Testable math helpers (`src/gameMath.js`)
- Unit tests (`test/gameMath.test.js`)
- GitHub templates and CI workflow (`.github/*`)

## Traceability

- Use issue references in commits, e.g. `Closes #12`.
- Use branch names like `feat/space-invaders-core`.
- Keep pull requests focused on one issue group.
