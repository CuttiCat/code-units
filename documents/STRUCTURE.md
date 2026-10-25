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
    - `index.ts` — public entry
    - `from.ts` — `fromCodeUnits`
    - `to.ts` — `toCodeUnits`
  - `tests/` — Node.js test runner via `tsx`, mirrors `lib/`
    - `from.test.ts`
    - `to.test.ts`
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
  - `.cursorignore`
  - `.gitattributes`
  - `.vscode/`
    - `settings.json` — shared editor settings
    - `extensions.json` — recommended VS Code / Cursor extensions
  - `LICENSE.txt`
  - `README.md`

## Configuration

- **tsconfig.json** — TypeScript for `lib/` and `tests/`; path alias `@/*` → `./lib/*`
- **tsconfig.build.json** — extends tsconfig, `lib/` only for production build
- **tsdown.config.ts** — entry `lib/index.ts`, output `dist/`, ESM + `.d.ts`
- **biome.json** — lint and format
- **.markdownlint.json** — Markdown line length **100** (MD013); see
  [STYLE_GUIDE.md](STYLE_GUIDE.md#markdown)
- **.vscode/settings.json** — shared VS Code / Cursor settings
- **.vscode/extensions.json** — Biome + markdownlint recommendations
- **gitflic-ci.yaml** — lint → test/build → publish on git tag
