# fio for iOS

Native SwiftUI app for looking up which breaker feeds a light or socket and where each patch port leads. Read-only for now; editing comes later.

## Layout

| Path          | What                                                                                                                                                                                                                                    |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `project.yml` | XcodeGen spec. The `.xcodeproj` is generated and not committed.                                                                                                                                                                         |
| `FioKit/`     | Swift package with everything that doesn't need UIKit: the data model, the repository protocol and in-memory sample, seed data, search, the "which breaker" answers, deep link parsing and the label parser. Builds and tests on Linux. |
| `Shared/`     | SwiftUI views and the app model, used by both the app and the App Clip. Also the asset catalog, with the app icons copied from `packages/brand/ios` (default, dark and tinted) and the brand's indigo as the accent colour.             |
| `Fio/`        | App-only code: tab bar, site switcher, VisionKit scanner, App Intents and Siri shortcuts.                                                                                                                                               |
| `FioClip/`    | App Clip entry point. Opens a site from the cabinet QR code and shows Find without installing the app.                                                                                                                                  |
| `FioTests/`   | Tests for the app model: start-up, deep link routing in the app and the clip, share links.                                                                                                                                              |

## Getting started

```sh
brew install xcodegen
cd apps/ios
xcodegen generate
open Fio.xcodeproj
```

Set your team in the Fio and FioClip targets before running on a device. The Fio scheme runs the app model tests (`FioTests`) and the FioKit tests; the FioClip scheme launches the clip with `https://fio.app/s/site_seed/f2` as its invocation URL.

FioKit on its own, on macOS or Linux:

```sh
cd apps/ios/FioKit
swift test
```

## Font

The app and the App Clip use Geist: Regular for body text, Medium for UI labels (buttons, tab bar, segmented controls), SemiBold for headings, and Geist Mono for breaker and port codes. `Font.fio(_:_:mono:)` in `Shared/Typography.swift` wraps `Font.custom(_:size:relativeTo:)`, so Dynamic Type still scales it; `FioAppearance` sets the same faces on navigation bars, the tab bar and segmented controls through `UIFontMetrics`.

The font files in `Shared/Resources/Fonts` come unmodified from the `geist` npm package (1.10.0) and are licensed under the SIL Open Font License; `OFL.txt` sits next to them. Both targets register them through `UIAppFonts`.

## Screens

- **Find**: search for a light, socket, appliance, room or code. Each result says which breaker to switch off, what else goes dark and which RCD sits upstream. Room chips and all circuits when the search is empty.
- **Panel**: the DIN rows drawn to scale, then every module by row. Module detail shows what a breaker feeds, what an RCD protects and where it sits.
- **Rooms**: floors and rooms, filterable by power or network. Room detail lists points by breaker and the ports in that room.
- **Network**: the patch panel grid and every port in use. Port detail says where it leads, the device and PoE.
- Toolbar on every tab: site switcher (with a share link) and the scanner.

## Links and QR codes

The same URL works everywhere: in the QR code printed on the cabinet, as a universal link, as the App Clip invocation URL and on the web.

- `https://fio.app/s/<site>` opens a site.
- `https://fio.app/s/<site>/<key>` or `https://fio.app/s/<site>#<key>` also opens a module (`f7`, `fi1`) or a port (`p8`).
- `fio://site/<site>/<key>` is the custom scheme fallback.

`fio.app` is a placeholder until the domain is decided. It lives in `DeepLink.universalHost` and in the associated domains in `project.yml`. Universal links and the App Clip also need an `apple-app-site-association` file on that domain and an App Clip experience in App Store Connect.

Until there is a backend, only the seeded sites (`site_seed`, `site_garden`) open; other links show a notice.

Module keys are the code (`f7`) when it is unique across the site's panels, otherwise `m-<module id>`. Port keys are `p<n>` for the first cabinet and `<cabinet id>-p<n>` for the others.

## Siri and Shortcuts

- **Find the breaker**: "Which breaker is the Kitchen Ceiling light in fio". The light or socket is an app entity, so Siri can offer every point on the current site.
- **Ask which breaker**: free text, e.g. "which breaker is the kitchen light?", answered from the current site with the same matching as Find.

## Scanning

The scanner uses VisionKit's `DataScannerViewController`. A fio QR code opens its site. Text on a printed label or table is parsed into breakers and ports (`F7 B16 Kitchen sockets`, `FI1 40A 30mA`, `Port 8 Hallway ceiling PoE`) and shown as a preview; importing it needs editing, which isn't built yet.

## Data

`FioKit/Sources/FioKit/Model.swift` mirrors `@workspace/core`'s schema (`packages/core/src/schema.ts`) field for field: a `Site` with `floors` → `rooms` (stable ids), `panels` → `modules` → `points` (with `roomId`), and `cabinets` → `ports`. Module order within a row is array order and `PanelLayout` derives the DIN slots, like `layoutPanel()`. Nullable fields are written as `null`, so JSON round-trips with the web app; `SiteFile` reads and writes the `{ "format": "fio.site", "site": … }` export. Data access goes through `SiteRepository` (`list`, `get`, `save`, `remove`); `InMemorySiteRepository.sample` serves the same seed site as `createSeedSite()` plus a small garden house, until a backend is chosen.

## Not done yet

- Editing, sync and sign-in (need a backend). The repository has no change subscription yet.
- Importing the old prototype export; the web app's `importSite` handles that.
- The domain, AASA file and App Store Connect setup for universal links and the App Clip.
