# @workspace/brand

The fio identity: logo sources, app icons and Open Graph templates.

## The mark

“Fio” is Portuguese and Italian for wire. The mark is one cable that leaves a terminal (the copper dot), runs down the stem of an **i**, turns along the bottom and closes into the loop of an **o**. The wordmark is Geist Medium, outlined, with the dot of the i set in copper.

| File                     | Use                                                                 |
| ------------------------ | ------------------------------------------------------------------- |
| `svg/logomark.svg`       | Mark on light backgrounds, 40 px and up                             |
| `svg/logomark-small.svg` | Heavier cut for 32 px and below: favicons, tab bars, printed labels |
| `svg/wordmark.svg`       | “fio” on its own, for places where the mark is already shown        |
| `svg/lockup.svg`         | Mark and wordmark together: headers, documents, the printed PDF     |

Every file has a `-dark` version for dark backgrounds and a `-mono` version that draws in `currentColor`, so it takes the text colour of its parent.

Do not redraw, stretch, outline or recolour the mark beyond these files. Keep clear space of at least the dot’s diameter on all sides.

## Colour

| Token        | Hex       | Role                                                                |
| ------------ | --------- | ------------------------------------------------------------------- |
| Copper       | `#c8622d` | The dot, on light backgrounds. Brand only, never for UI             |
| Copper light | `#e0874f` | The dot, on dark backgrounds                                        |
| Ink          | `#0a0a0a` | The wire and wordmark (neutral 950)                                 |
| Paper        | `#fafafa` | Light surfaces and the wire on dark (neutral 50)                    |
| Indigo       | `#432dd7` | UI primary from the shadcn theme (indigo 700); not part of the logo |

The app keeps the shadcn neutral theme with indigo for actions, links and focus. Copper appears only in the logo, the app icon and marketing images, so it never competes with interactive elements.

## Type

The wordmark is drawn from Geist Medium and lives only as outlines in the logo files; never retype it.

Satoshi (Indian Type Foundry, via Fontshare) is the typeface for everything else: headings in Bold (700), body in Regular (400), labels and buttons in Medium (500). Use tabular figures for breaker and port codes such as `F12` or `P07`.

Satoshi is licensed under the ITF Free Font License. It may be used and self-hosted for fio's own website and apps, and in images such as the OG cards. It may not be modified (no subsetting or format conversion), shared through a public repository, or offered to third parties. The font files are never committed: `packages/ui` fetches them from Fontshare on install, the iOS app with `apps/ios/scripts/fetch-fonts.sh`, and this package's generator into `node_modules/.cache`.

## Printed labels

Labels print black on white, often on 1-bit thermal printers. Use `logomark-small-mono.svg` with the text set to black. It stays legible down to 20 px tall at 180 dpi (about 3 mm). For anything shorter, leave the mark out and print the QR code alone.

## iOS app icon

The iOS app reads its icons from `ios/`:

- `AppIcon-1024.png`: the default icon, ink wire and copper dot on white
- `AppIcon-1024-dark.png`: the dark appearance, light wire on a transparent background (iOS adds its dark backdrop)
- `AppIcon-1024-tinted.png`: the tinted appearance, grayscale on black

The `.svg` files next to them are the sources.

## Open Graph

`src/og.ts` builds 1200×630 SVGs:

- `defaultOgImage()` renders `apps/web/public/og.png`.
- `siteOgImage({ name, breakers, ports, rooms })` is the template for a shared site page. It shortens long names and changes the type size to fit. The text is set in Satoshi, so the renderer must load the Satoshi font files; `@resvg/resvg-js` with `font.fontFiles` does this (see `scripts/generate.ts`). `og/og-site-example.png` shows the output.

## Regenerating

```sh
pnpm --filter @workspace/brand generate
```

This writes `svg/`, `ios/`, `og/`, and the favicons, manifest icons, `site.webmanifest` and `og.png` in `apps/web/public`. The script downloads Satoshi from Fontshare into `node_modules/.cache/satoshi` on first run, so it needs network access once. Change the geometry or colours in `src/mark.ts`, never the generated files.
