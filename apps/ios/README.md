# fio for iOS

Native SwiftUI app for looking up which breaker feeds a light or socket, and for setting up a panel and mapping what each switch feeds.

## Layout

| Path          | What                                                                                                                                                                                                                                         |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `project.yml` | XcodeGen spec. The `.xcodeproj` is generated and not committed.                                                                                                                                                                              |
| `FioKit/`     | Swift package with everything that doesn't need UIKit: the data model, the repository protocol and in-memory sample, seed data, search, the "which breaker" answers, deep link parsing and the label parser. Builds and tests on Linux.      |
| `Shared/`     | SwiftUI views and the app model, used by both the app and the App Clip. Also the asset catalog, with the app icons copied from `packages/brand/ios` (default, dark and tinted) and the brand's sky (shadcn sky preset) as the accent colour. |
| `Fio/`        | App-only code: tab bar, menus, VisionKit scanner, App Intents and Siri shortcuts.                                                                                                                                                            |
| `FioClip/`    | App Clip entry point. Opens a site from the panel QR code and shows Rooms without installing the app.                                                                                                                                        |
| `FioTests/`   | Tests for the app model: start-up, deep link routing in the app and the clip, share links.                                                                                                                                                   |

## Getting started

```sh
brew install xcodegen
cd apps/ios
xcodegen generate
open Fio.xcodeproj
```

Set your team in the Fio and FioClip targets before running on a device. The Fio scheme runs the app model tests (`FioTests`) and the FioKit tests; the FioClip scheme launches the clip with `https://app.fio.how/s/site_seed/f2` as its invocation URL.

FioKit on its own, on macOS or Linux:

```sh
cd apps/ios/FioKit
swift test
```

`ApplyOpsFixtureTests` runs `packages/core/fixtures/apply-ops.json` against `Site.apply(_:)`, so the Swift ops give the same sites as the web. A new op type in the fixture fails it until it is ported or listed as not ported. Format with `swift format -i -r apps/ios` (config in `apps/ios/.swift-format`); CI runs `swift format lint --strict`.

`apps/ios/unused.sh` finds unused Swift code (`brew install periphery`). It compiles each module directly instead of building the app, so a new target or source folder in `project.yml` has to be added there too.

## Font

The app and the App Clip use Geist: Regular for body text, Medium for UI labels (buttons, tab bar, segmented controls), SemiBold for headings, and Geist Mono for switch codes. `Font.fio(_:_:mono:)` in `Shared/Typography.swift` wraps `Font.custom(_:size:relativeTo:)`, so Dynamic Type still scales it; `FioAppearance` sets the same faces on navigation bars, the tab bar and segmented controls through `UIFontMetrics`.

The font files in `Shared/Resources/Fonts` come unmodified from the `geist` npm package (1.10.0) and are licensed under the SIL Open Font License; `OFL.txt` sits next to them. Both targets register them through `UIAppFonts`.

## Screens

Two pages, one per question. **Rooms** starts from a device: what turns it off? **Panel** starts from a switch: what does it turn off? In every list the name is on the left and the code on the right. Positions are in words ("top row, 3rd from the right", counted from the left while the row has free slots). Only the Panel page and moving a switch show the whole panel; setup and mapping show one row at a time.

- **Rooms** opens on search and every room, each with its codes. A room with nothing in it says "Add a device", which names one and finds its switch; "Add a room" is at the end and opens the rooms step of setup. Tap a room, then a thing. Nothing found offers to find its switch.
- **Answer**, the same page for every switch, is titled with what you tapped: the thing (then "Switch off Kitchen sockets") or the switch's label. Below: where it sits, its code, its row, what else it turns off, and "Fed by" and "Feeds" when they are set. "Edit" shows the ways to change it: "Move" puts a thing on the switch that really turns it off, suggesting the nearest in the same room first, and "Fed by", "Feeds" and "Type" can be changed. "Edit" next to a thing changes its name, kind or room, or removes it (`Shared/ThingSheet.swift`). "Code, strength and size" opens `Shared/SwitchSheet.swift`; below it a switch can be moved, added on either side or removed, which leaves its place empty. "Move A5 to another spot" (`Shared/MoveSwitchSheet.swift`, rules in FioKit's `SwitchMove`) shows the whole panel: tap an empty slot to put it there, or a switch to trade places. Nothing is saved until Save. No other code changes when you move, add or remove one. A label is cleared when it only named the thing that leaves, or would hide the one that arrives.
- **Room** says which switches turn the whole room off, then lists its things under the switch that feeds them.
- **Panel** (`Shared/PanelDrawing.swift`) draws every row at its real widths, with every switch's name and code and the empty slots. Tap a switch: a card says what it turns off, what it feeds and what feeds it, the connected switches lift and the rest fade. Tap the card for its answer page. A row with nothing in it offers "Add a switch". Name, codes, rows and slots per row are in "Panel settings" in the Panel menu; rows and slots can't go below what is on the panel. "Delete panel" is there too and asks first; deleting the only one leaves the home without a panel. Every slot is at least 44 points wide; rows too wide for the phone scroll sideways together, and an arrow shows that until you scroll. With more than one panel, a picker at the top switches between them.
- **Label** shows after Edit on a switch's page (`Shared/LabelSection.swift`). **Edit labels** (Panel menu, `Fio/EditLabelsView.swift`) lists every switch with its label to type over, capitalizes them all, or translates them all with Claude Haiku (needs an account). The old label stays under each changed one, and nothing changes until Save. The rules are in FioKit's `LabelEdits`.
- **Print labels** (Panel menu, `Fio/LabelsView.swift`): an A4 PDF with a strip per row, then the full table. The labels or the table can be left out, and the table's QR code too. Each choice shows a small drawing of its page (`Fio/PrintDrawings.swift`), and the phone remembers the choice. Cells are 17.5 mm per slot, or the panel's own width once someone measures a row. AirPrint goes through `ActualSizePrinter`, which draws the pages unscaled on any paper. Signed in, the table carries a QR code for a share link, and printing again keeps the same link. Switches with nothing on them are flagged before printing, the preview steps through the rows, and after a print fio says how many changes the site has had since (kept on the device).
- The tab bar sits on the left on iOS 26. iOS has no setting for that, so `LeadingTabBar` shifts what the native bar draws. It looks for the capsule among the bar's direct subviews: check it on each major iOS version.
- Tapping a tab always goes back to its first page; Rooms also clears the search.
- Each tab has one menu. Rooms' is about the site: switch home, "The power is out" (which switches to look at, and your electrician's number), scan a code, share link, Homes, account. Panel's is about the panel: print labels, map the switches, add a panel.
- The App Clip shows Rooms with "Look at the panel" and "The power is out" below the rooms.
- **Homes** (Rooms menu, `SitesView`): New home, and every site with when it last changed. Tap one to open it; swipe or long-press to rename or delete it. Delete home asks first and also forgets that site's mapping notes and print record on the device. Deleting the last site starts setup for a new one.

## Setup and mapping

A site with no panels opens setup. The very first one starts with a three-step intro (find your panel, show fio what's inside, switch off and see what goes dark) that ends with "I'm at my panel". Its drawings are generated from `packages/illustrations`. The Panel menu opens mapping again and adds another panel; Homes starts a new one. "Map just one thing" on a new home's first screen skips the drawing: name a thing, find its switch, count where it is (`OneThingView`). The flows run in one full-screen `NavigationStack` (`Shared/FlowView.swift`), edit through `SiteEditor` and never show the whole panel, only one row at a time.

- **Setup** (about 2 minutes): the site's name and, optionally, the panel's (it never assumes the main one), rows and slots per row, then each row left to right by tapping how many slots each breaker takes, with any empty slots before it. Codes are the panel's letter plus a counting number (A1, A2…). Setup fills in the first letter no other panel uses, and it can be changed there or later under "Panel settings" in the Panel menu, for all codes at once. Nothing stores the letter: it is read from the codes. The first panel then asks for rooms, which can be skipped. There's one floor by default. Setup never asks what kind of switch it is: "Type" on the switch's page can say Main switch, RCD or Other later.
- **From a photo** (`Fio/PanelPhotoView.swift`, `Fio/CheckPanelView.swift`): "Use a photo instead" on the rows and slots screen, for a panel with no labels or things yet. It needs an account. The server reads the photo and `PanelReading.filling` turns the answer into ops. Then one page shows the photo and every label, row by row. Tap one to fix it next to its piece of the photo; "Is this right?" marks the ones fio isn't sure about. Nothing has to be confirmed one by one. While `SiteEditor.check` is set nothing is saved; "Save" keeps it and opens the Panel page, going back or leaving drops it. The App Clip doesn't have this: the app passes the screens in through `photoSteps`.
- **Pick a way**, which can be switched any time:
  - **Start at the panel**: fio picks the next switch nobody has tried in panel order from the last one you switched off, whatever its type and also when it has a label, and says where it is in words. A switch left out earlier comes after that, and fio says so. A main switch, one that feeds others, a named "Other" or a "Spare" is left out. Switch it off, then add what went dead. Things named before can be added with one tap; a thing already on another switch is moved only after asking. "I don't know what it turns off" takes one tap: it keeps the words on the panel ("Reserva") as the label, or "Nothing found" without any, counts as done, and stays in "What's left" and on the switch's page to find out later. "Much more went off" marks the switch as the main switch, or as one that feeds others, and counts it as mapped.
  - **Start at a socket or light**: name the thing, pick Socket, Light or Appliance, optionally a room and a hunch. fio then asks you to flip one switch at a time: the hunch first, then one-slot switches nobody has tried, then the tried ones, then wider switches, then those that feed others and the main switch.
- **Progress** says "14 labelled, 0 of 14 tried": a label, typed or read from a photo, is not a try. A switch counts as tried once something is on it or someone switched it off and noted the result (FioKit's `MappingProgress`).
- **Leaving** with a switch still off asks "Is A5 back on?" first (`Shared/BackOnAlert.swift`).
- **What's left**: switches not tried yet, switches with nothing attached and named things without a switch, each with a hint and an action.

"Checked, nothing attached", "feeds others", the last switch you switched off and things named but not found yet live on the device (`MappingState`, per site in `UserDefaults`) until the model has a place for them.

## Account and sync

Sites live on the phone (`FileSiteRepository`, JSON files in Application Support) until you sign in. **Sign in to sync** in the Rooms menu asks for an email, sends a 6-digit code (better-auth email OTP) and signs in with it, so it works without universal links or passkeys. "Continue with Google" and "Continue with Apple" show below that when `/api/sign-in-methods` offers them. Google opens in the system's sign-in sheet with the iOS client ID from that answer (`GoogleSignIn`, no Google SDK), Apple uses the system button. Both send the ID token to `/api/auth/sign-in/social`. Sign in with Apple needs a paid Apple team: for a free one, take `applesignin` and `associated-domains` out of the entitlements in `project.yml` locally. The session token goes to the Keychain and every request sends it as `Authorization: Bearer`.

On sign-in, sites on the phone move into the account (`SiteAdoption`, the same rules as the web: a site already there is skipped, one with the same id but other content is kept as "… (from this device)"). Signed in, `SyncedSiteRepository` reads from `https://app.fio.how/api/v1`, keeps a copy of each site on the phone and saves the whole site, last write wins like the web's save. Edits made offline wait in an outbox and upload when the app is back online or comes to the front. Signing out or deleting the account clears the account's copy from the phone.

## Links and QR codes

The same URL works everywhere: as a universal link, as the App Clip invocation URL and on the web. Printed QR codes hold a share link instead (`/home/<token>`), so people without an account can open them; the in-app scanner sends links it doesn't know to the browser.

- `https://app.fio.how/home/<name>` opens a site, where the name is its id without `site_`; `fio.how` and `www.fio.how` links open too.
- `https://app.fio.how/home/<name>/b/<key>` or `https://app.fio.how/home/<name>#<key>` also opens a switch (`f7`, `fi1`).
- Older `https://app.fio.how/s/<site>` links, with the whole id, keep working.
- `fio://site/<site>/<key>` is the custom scheme fallback.

A link to a site opens Rooms; a link to a switch opens its answer, in the app and in the App Clip, which shows the site read only.

The host lives in `DeepLink.universalHost` and in the associated domains in `project.yml`. Universal links and the App Clip also need an `apple-app-site-association` file on those hosts and an App Clip experience in App Store Connect.

Until there is a backend, only the seeded sites (`site_seed`, `site_garden`) open; other links show a notice.

Switch keys are the code (`f7`) when it is unique across the site's panels, otherwise `s-<switch id>`.

## Siri and Shortcuts

- **Find the breaker**: "Which breaker is the Kitchen Ceiling light in fio". The light or socket is an app entity, so Siri can offer every thing on the current site.

## Scanning

The scanner uses VisionKit's `DataScannerViewController`. A fio QR code opens its site. Text on a printed label or table is parsed into switches (`F7 B16 Kitchen sockets`, `FI1 40A 30mA`) and shown as a preview; importing it isn't built yet.

## Data

`FioKit/Sources/FioKit/Model.swift` mirrors `@workspace/core`'s schema (`packages/core/src/schema.ts`) field for field: a `Site` with `floors` → `rooms` (stable ids) and `panels` → `switches` → `things` (with `roomId`). Switch order within a row is array order and `PanelLayout` derives the DIN slots, counting each switch's `gap`, like `layoutPanel()`. Nullable fields are written as `null`, so JSON round-trips with the web app; `SiteFile` reads and writes the `{ "format": "fio.site", "site": … }` export. Edits are `SiteOp` values named and shaped after `@workspace/core`'s ops (`site.rename`, `floor.add`, `room.add`, `panel.update`, `switch.add`, `switch.move`, `thing.add`, `thing.move`…), applied with `Site.apply(_:)` and saved through the repository. Code helpers (`nextCode`, `splitCode`, `compareCodes`) are ported from `codes.ts`. Data access goes through `SiteRepository` (`list`, `get`, `save`, `remove`); `InMemorySiteRepository.sample` serves the same seed site as `createSeedSite()` plus a small garden house, until a backend is chosen.

## Not done yet

- Sync and sign-in (need a backend). Edits are saved in memory only. The repository has no change subscription yet.
- The domain, AASA file and App Store Connect setup for universal links and the App Clip.
