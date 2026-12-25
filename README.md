# Warframe Worldstate Parser

Parse the Warframe worldstate into useable javascript objects.

[![Supported by the Warframe Community Developers](https://img.shields.io/badge/Warframe_Comm_Devs-supported-blue.svg?color=2E96EF&logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyOTgiIGhlaWdodD0iMTczIiB2aWV3Qm94PSIwIDAgMjk4IDE3MyI%2BPHBhdGggZD0iTTE4NSA2N2MxNSA4IDI4IDE2IDMxIDE5czIzIDE4LTcgNjBjMCAwIDM1LTMxIDI2LTc5LTE0LTctNjItMzYtNzAtNDUtNC01LTEwLTEyLTE1LTIyLTUgMTAtOSAxNC0xNSAyMi0xMyAxMy01OCAzOC03MiA0NS05IDQ4IDI2IDc5IDI2IDc5LTMwLTQyLTEwLTU3LTctNjBsMzEtMTkgMzYtMjIgMzYgMjJ6TTU1IDE3M2wtMTctM2MtOC0xOS0yMC00NC0yNC01MC01LTctNy0xMS0xNC0xNWwxOC0yYzE2LTMgMjItNyAzMi0xMyAxIDYgMCA5IDIgMTQtNiA0LTIxIDEwLTI0IDE2IDMgMTQgNSAyNyAyNyA1M3ptMTYtMTFsLTktMi0xNC0yOWEzMCAzMCAwIDAgMC04LThoN2wxMy00IDQgN2MtMyAyLTcgMy04IDZhODYgODYgMCAwIDAgMTUgMzB6bTE3MiAxMWwxNy0zYzgtMTkgMjAtNDQgMjQtNTAgNS03IDctMTEgMTQtMTVsLTE4LTJjLTE2LTMtMjItNy0zMi0xMy0xIDYgMCA5LTIgMTQgNiA0IDIxIDEwIDI0IDE2LTMgMTQtNSAyNy0yNyA1M3ptLTE2LTExbDktMiAxNC0yOWEzMCAzMCAwIDAgMSA4LThoLTdsLTEzLTQtNCA3YzMgMiA3IDMgOCA2YTg2IDg2IDAgMCAxLTE1IDMwem0tNzktNDBsLTYtNmMtMSAzLTMgNi02IDdsNSA1YTUgNSAwIDAgMSAyIDB6bS0xMy0yYTQgNCAwIDAgMSAxLTJsMi0yYTQgNCAwIDAgMSAyLTFsNC0xNy0xNy0xMC04IDcgMTMgOC0yIDctNyAyLTgtMTItOCA4IDEwIDE3em0xMiAxMWE1IDUgMCAwIDAtNC0yIDQgNCAwIDAgMC0zIDFsLTMwIDI3YTUgNSAwIDAgMCAwIDdsNCA0YTYgNiAwIDAgMCA0IDIgNSA1IDAgMCAwIDMtMWwyNy0zMWMyLTIgMS01LTEtN3ptMzkgMjZsLTMwLTI4LTYgNmE1IDUgMCAwIDEgMCAzbDI2IDI5YTEgMSAwIDAgMCAxIDBsNS0yIDItMmMxLTIgMy01IDItNnptNS00NWEyIDIgMCAwIDAtNCAwbC0xIDEtMi00YzEtMy01LTktNS05LTEzLTE0LTIzLTE0LTI3LTEzLTIgMS0yIDEgMCAyIDE0IDIgMTUgMTAgMTMgMTNhNCA0IDAgMCAwLTEgMyAzIDMgMCAwIDAgMSAxbC0yMSAyMmE3IDcgMCAwIDEgNCAyIDggOCAwIDAgMSAyIDNsMjAtMjFhNyA3IDAgMCAwIDEgMSA0IDQgMCAwIDAgNCAwYzEtMSA2IDMgNyA0aC0xYTMgMyAwIDAgMCAwIDQgMiAyIDAgMCAwIDQgMGw2LTZhMyAzIDAgMCAwIDAtM3oiIGZpbGw9IiMyZTk2ZWYiIGZpbGwtcnVsZT0iZXZlbm9kZCIvPjwvc3ZnPg%3D%3D)](https://github.com/WFCD/banner/blob/master/PROJECTS.md)
[![Crowdin](https://d322cqt584bo4o.cloudfront.net/genesis-parser/localized.svg)](https://crowdin.com/project/genesis-parser)
[![Coverage Status](https://coveralls.io/repos/github/WFCD/warframe-worldstate-parser/badge.svg?branch=master)](https://coveralls.io/github/WFCD/warframe-worldstate-parser?branch=master)
[![Discord](https://img.shields.io/discord/256087517353213954.svg?logo=discord)](https://discord.gg/jGZxH9f)
[![semantic-release: angular](https://img.shields.io/badge/semantic--release-angular-e10079?logo=semantic-release)](https://github.com/semantic-release/semantic-release)

## Documentation

You can find the documentation [here](https://wfcd.github.io/warframe-worldstate-parser/)

## Installation

```shell
$ npm i -S warframe-worldstate-parser
```

For the most part, you'll have a better experience consuming the product of this from the information in [Live version](#live-version)

## Example usage

```javascript
// import WorldState from 'warframe-worldstate-data';
// using this syntax to make it precisely testable in a test
const WorldStateParser = await import('warframe-worldstate-parser');
const worldstateData = await fetch('https://api.warframe.com/cdn/worldState.php').then((data) => data.text());

const ws = await WorldStateParser(worldstateData);

console.log(ws.alerts[0].toString());
```

## Parser options

`WorldState.build(json, deps)` and `new WorldState(data, deps)` accept an optional dependency object. `build` accepts either the raw JSON string or an already parsed object:

| Option | Description |
| --- | --- |
| `locale` | Locale used for translated names (default `'en'`). |
| `logger` | Object with a `debug(message)` method. |
| `now` | Function returning the current time in milliseconds, used when building time-based fields; defaults to `Date.now`. |
| `fetch` | Fetch implementation used for optional external job-reward lookups. |
| `apiBaseUrl` | Base URL for the drops API used by those lookups. |
| `skipJobLookups` | Set to `true` to skip those optional lookups entirely. |
| `vendorRotations` | Pre-fetched Tenet/Coda rotation data (the result of `fetchVendorRotations()`) attached to the parsed result. |
| `fetchVendorRotations` | Set to `true` to fetch the vendor rotations during `WorldState.build`. |
| `vendorRotationBaseUrl` | Base URL for the vendor rotation JSON files. |
| `kuvaData` / `sentientData` | Optional external mission and outpost data. |
| `extensions` | Parsers applied after parsing; see below. |

The raw payload that was parsed is available as a non-enumerable `raw` property on the `WorldState` object.

### Extensions

Each extension is `{ key, parse }`; `parse(data, deps)` receives the raw worldstate payload and returns the value assigned to `WorldState[key]`.

```javascript
const ws = await WorldStateParser(worldstateData, {
  locale: 'en',
  extensions: [
    {
      key: 'myValue',
      parse: (data) => data.BuildLabel,
    },
  ],
});

console.log(ws.myValue);
```

### Vendor rotations

Tenet and Coda weapon-store rotations come from a separate data source:
`https://1499501762.github.io/warframe-vendor-rotation-public/api/vendor/tenet.json`
and `https://1499501762.github.io/warframe-vendor-rotation-public/api/vendor/coda.json`.
Both rotate every 4 days at 00:00 UTC, but Tenet follows the 2015-12-03 epoch
while Coda follows the 2025-03-18 epoch; Coda alternates batches A and B on
each boundary. Each document's `expires_at_ms` is the end of the current
rotation.

`fetchVendorRotations()` fetches and validates both documents through the
injected fetch implementation and returns `{ tenet, coda }`. Pass
`fetchVendorRotations: true` to let `WorldState.build` perform that fetch, or
pass an already fetched object as `vendorRotations`.

```javascript
const ws = await WorldStateParser(worldstateData, {
  locale: 'en',
  fetchVendorRotations: true,
});

console.log(ws.vendorRotations?.tenet.offers);
console.log(ws.vendorRotations?.coda.batch);
```

Each rotation exposes `expiresAt`, `expiresAtMs`, `expired`, `offers`
(`{ name, element, bonus, percent }`), and, for Coda, `batch`. Fetch failures
are logged through `logger` and leave `vendorRotations` undefined.

## Live version

See the parser in action here:

[![PC API](https://img.shields.io/badge/API-PC-red.svg)](https://api.warframestat.us/pc)
[![PS4 API](https://img.shields.io/badge/API-PS4-blue.svg)](https://api.warframestat.us/ps4)
[![XB1 API](https://img.shields.io/badge/API-XB1-brightgreen.svg)](https://api.warframestat.us/xb1)
[![Switch API](https://img.shields.io/badge/API-Switch-orange.svg)](https://api.warframestat.us/swi)
