# @cutticat/code-units

Put two raw bytes in one JavaScript character.

## Table of Contents

- [Overview](#overview)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [API](#api)
- [Documentation](#documentation)
- [Requirements](#requirements)

## Overview

Some APIs only accept a string. `localStorage` is the usual one. Base64 spends four characters on
three bytes. Here one UTF-16 code unit holds two bytes, so the same quota fits more than twice the
payload.

The low byte is the low eight bits. The next byte is the high eight bits. `U+0000` and a lone
surrogate stay in the string.[^1] The pair is `String.fromCharCode` and `charCodeAt`. Those values
are data, and a decoder that demands valid UTF-16 will not keep them.

An even length round-trips. An odd trailing byte grows a code unit whose high eight bits are zero.
Pass the original length to `fromCodeUnits` to drop that zero. Omit `length` and the result is
`value.length * 2` bytes. A longer `length` throws.

## Installation

```bash
pnpm i @cutticat/code-units
```

## Quick Start

```typescript
import { fromCodeUnits, toCodeUnits } from "@cutticat/code-units"

const packed = toCodeUnits(new Uint8Array([0x34, 0x12, 0xab]))

packed.length // 2
packed.charCodeAt(0) // 0x1234 — low byte first
packed.charCodeAt(1) // 0x00ab — odd byte, high half zero

fromCodeUnits(packed) // Uint8Array [0x34, 0x12, 0xab, 0x00]
fromCodeUnits(packed, 3) // Uint8Array [0x34, 0x12, 0xab]
```

## API

- `toCodeUnits(bytes)` — bytes to a string, two per code unit, low byte first. An odd trailing byte
  uses a zero high byte. `U+0000` and lone surrogates are kept.
- `fromCodeUnits(value, length?)` — the string back to bytes. `length` defaults to
  `value.length * 2`. A shorter length keeps that many leading bytes. `TypeError` when `length` is
  not a finite integer. `RangeError` when it is negative or past the stored bytes.

## Documentation

Further documentation:

- [Project structure](documents/STRUCTURE.md)
- [Scripts](documents/SCRIPTS.md)
- [Style guide](documents/STYLE_GUIDE.md)
- [Contributing](documents/CONTRIBUTING.md)

Full API documentation is available in JSDoc comments. Use IDE autocomplete to browse.

## Requirements

- Node.js >= 22.18.0
- pnpm >= 10.17.0
- TypeScript >= 5.9.0

[^1]: Firefox before 97 (January 2022) could turn a lone surrogate in `localStorage` into `U+FFFD`
after a browser restart. The value went through UTF-8, and an unpaired surrogate does not survive
that round trip. `U+0000` and a real surrogate pair were left alone. A read in the same session was
left alone too. The bug is [1681300](https://bugzilla.mozilla.org/show_bug.cgi?id=1681300), fixed
in Firefox 97: an invalid UTF-16 string is stored as raw bytes. Current Firefox, including ESR 115,
is past that fix. In June 2026 the only pre-97 group
[Statcounter still listed](https://en.wikipedia.org/wiki/Template:Firefox_usage_share) was Firefox
10–16, 0.03% of all browsers. Chromium kept every code unit from `U+0000` through `U+FFFF` across
one reload.
