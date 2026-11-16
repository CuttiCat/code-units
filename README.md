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

`toCodeUnits` and `fromCodeUnits` convert a whole value. `toCodeUnitsStream` and
`fromCodeUnitsStream` convert one slice per pull, at most `unitsPerChunk` code units. The default
and the ceiling are `maxUnitsPerChunk`, 32768. Nothing is converted until something pulls, and
cancelling leaves the tail unread. `toCodeUnitsTransform` and `fromCodeUnitsTransform` take chunks
from another stream: bytes become strings, and strings become bytes. An empty value is an empty
string, or a stream that closes without a chunk.

An even length round-trips. An odd trailing byte grows a code unit whose high eight bits are zero.
Pass the original length to `fromCodeUnits` or `fromCodeUnitsStream` to drop that zero. Omit
`length` and the result is `value.length * 2` bytes. A longer `length` throws. So does a
`unitsPerChunk` below 1, past 32768, or not a finite integer. On a stream, a bad argument throws
before the stream is returned.

## Installation

```bash
pnpm i @cutticat/code-units
```

## Quick Start

```typescript
import {
  fromCodeUnits,
  fromCodeUnitsStream,
  toCodeUnits,
  toCodeUnitsStream,
} from "@cutticat/code-units"

const bytes = new Uint8Array([0x34, 0x12, 0xab])
const packed = toCodeUnits(bytes)

packed.length // 2
packed.charCodeAt(0) // 0x1234 — low byte first
packed.charCodeAt(1) // 0x00ab — odd byte, high half zero

const encoded = toCodeUnitsStream(bytes, 1)
const unit = await encoded.getReader().read()

unit.value.length // 1
unit.value.charCodeAt(0) // 0x1234 — the odd byte waits for the next pull

fromCodeUnits(packed) // Uint8Array [0x34, 0x12, 0xab, 0x00]
fromCodeUnits(packed, 3) // Uint8Array [0x34, 0x12, 0xab]

const decoded = fromCodeUnitsStream(packed, 3, 1)
const chunk = await decoded.getReader().read()

chunk.value // Uint8Array [0x34, 0x12]
```

## API

- `toCodeUnits(bytes)` — bytes to a string, two per code unit, low byte first. An odd trailing byte
  uses a zero high byte. `U+0000` and lone surrogates are kept.
- `toCodeUnitsStream(bytes, unitsPerChunk?)` — bytes to a stream of strings, two per code unit, low
  byte first. Each pull emits at most `unitsPerChunk` code units. Joining the chunks gives the
  `toCodeUnits` string, including a zero high byte on an odd tail. An empty input closes without a
  chunk.
- `toCodeUnitsTransform(unitsPerChunk?)` — a `TransformStream` from byte chunks to those strings.
  An odd byte waits for the next chunk. The leftover byte, when the writable closes, becomes a code
  unit whose high eight bits are zero.
- `fromCodeUnits(value, length?)` — the string back to bytes. `length` defaults to
  `value.length * 2`. A shorter length keeps that many leading bytes. `TypeError` when `length` is
  not a finite integer. `RangeError` when it is negative or past the stored bytes.
- `fromCodeUnitsStream(value, length?, unitsPerChunk?)` — the string back to a stream of bytes,
  low byte first. Each pull yields at most `unitsPerChunk` code units, cut to `length`. `length`
  defaults to `value.length * 2`. A bad `length` or `unitsPerChunk` throws before the stream is
  returned.
- `fromCodeUnitsTransform(unitsPerChunk?)` — a `TransformStream` from string chunks to those bytes.
  Each output holds at most `unitsPerChunk` code units. A string chunk ends on a code unit, so
  nothing is carried across chunks.
- `maxUnitsPerChunk` — the default and the maximum `unitsPerChunk`, 32768. A larger value throws
  before the stream or transform is returned.

## Documentation

Further documentation:

- [Project structure](documents/STRUCTURE.md)
- [Scripts](documents/SCRIPTS.md)
- [Style guide](documents/STYLE_GUIDE.md)
- [Contributing](documents/CONTRIBUTING.md)

Full API documentation is available in JSDoc comments. Use IDE autocomplete to browse.

## Requirements

- Node.js >= 24.14.0
- pnpm >= 12.21.0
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
