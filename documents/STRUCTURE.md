# @cutticat/code-units structure

> File and directory organization of the CuttiCat code-unit packing library.

## Contents

- [Overview](#overview)
- [Root directory](#root-directory)
- [Configuration](#configuration)

## Overview

`@cutticat/code-units` packs raw bytes into a JavaScript string, two bytes per UTF-16 code unit,
and reads that string back. Built as an ESM module via tsdown. Source in `lib/`, tests in
`tests/`, artifacts in `dist/`.

## Root directory

- `code-units/`
  - `lib/` — library source
    - `index.ts` — public entry. Re-exports `from/`, `to/`, and `maxUnitsPerChunk`
    - `constants.ts` — `maxUnitsPerChunk`
    - `internal/` — checks shared by `from` and `to`, not re-exported
      - `assertions.ts` — `assertUnitsPerChunk`, `assertCodeUnitLength`
    - `from/` — string back to bytes
      - `index.ts` — re-exports `fromCodeUnits`, `fromCodeUnitsStream`, and `fromCodeUnitsTransform`
      - `core.ts` — `fromCodeUnits`
      - `streams.ts` — `fromCodeUnitsStream`, `fromCodeUnitsTransform`
    - `to/` — bytes into a string
      - `index.ts` — re-exports `toCodeUnits`, `toCodeUnitsStream`, and `toCodeUnitsTransform`
      - `core.ts` — `toCodeUnits`
      - `streams.ts` — `toCodeUnitsStream`, `toCodeUnitsTransform`
  - `tests/` — Node.js test runner on native type stripping, mirrors `lib/`
    - `from/`
      - `core.test.ts`
      - `streams.test.ts`
    - `to/`
      - `core.test.ts`
      - `streams.test.ts`
  - `documents/` — documentation
  - `dist/` — build artifacts (generated, not committed)
  - `package.json`
  - `tsconfig.json`
  - `tsconfig.build.json`
  - `tsdown.config.ts`
  - `biome.json`
  - `gitflic-ci.yaml`
  - `pnpm-workspace.yaml`
  - `.markdownlint.json`
  - `.editorconfig`
  - `.gitignore`
  - `.gitattributes`
  - `.husky/` — git hooks (`pre-commit`, `pre-push`), installed by `pnpm install`
  - `.vscode/`
    - `settings.json` — shared editor settings
    - `extensions.json` — recommended VS Code extensions
  - `LICENSE.txt`
  - `README.md`

## Configuration

- **package.json** `imports` — subpath import `#/*` → `./lib/*`; tests import the code under
  test through it
- **tsconfig.json** — TypeScript 7 for `lib/` and `tests/`; `.ts` import extensions and erasable
  syntax only, so Node.js runs the sources as is; `lib` matches the `engines.node` floor
- **tsconfig.build.json** — extends tsconfig, `lib/` only for production build, with
  `isolatedDeclarations`
- **tsdown.config.ts** — entry `lib/index.ts`, output `dist/`, ESM + `.d.ts`
- **biome.json** — lint, format and import order (Markdown formatter off); the rules it
  enforces are listed in [STYLE_GUIDE.md](STYLE_GUIDE.md#checked-by-tools)
- **pnpm-workspace.yaml** — pnpm dependency permissions; tsdown agent skills are denied;
  `@cutticat/*` skips the one-day `minimumReleaseAge` delay, since our own CI publishes it
- **.markdownlint.json** — Markdown line length **100** (MD013); see
  [STYLE_GUIDE.md](STYLE_GUIDE.md#markdown)
- **.vscode/settings.json** — shared VS Code settings
- **.vscode/extensions.json** — Biome, markdownlint and TypeScript 7 recommendations
- **gitflic-ci.yaml** — lint → test/build → publish on git tag
