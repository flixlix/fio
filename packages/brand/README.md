# @workspace/brand

The fio brand guidelines, logo files and generated icons.

## 1. Basics

- **Name:** fio. Always lowercase, also at the start of a sentence. Never "Fio" or "FIO".
- **Meaning:** "wire" in Portuguese and Italian.
- **Product:** a web and iOS app that maps a home's electrical panel and network cabinet: what each breaker powers and where each patch port leads.
- **Audience:** homeowners and renters who aren't electricians, plus the electricians and family members they share with.
- **Look:** modern, simple, rounded.

## 2. The idea behind the mark

Two wires cross, like the twisted pair inside a network cable.

- **Live wire:** solid, on top, ends in a filled dot. It means on, found, the one you want.
- **Unlit wire:** faint, behind, ends in an open ring. It means off, everything else.

I and O are the usual on and off marks on a power switch, and they are the last two letters of the name. Keep "solid dot = on, open ring = off" if you reuse this idea in the interface.

## 3. Which file to use

| Where                                  | File                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------ |
| Website header, app sign-in, most uses | `logo/logo-filled.svg`                                                               |
| The same, on a dark background         | `logo/logo-filled-on-dark.svg`                                                       |
| Large on white                         | `logo/logo-line.svg`                                                                 |
| Large on dark                          | `logo/logo-line-on-dark.svg`                                                         |
| On a #0069A8 area                      | `logo/logo-line-on-primary.svg`                                                      |
| Black print and labels                 | `mono/logo-black.svg`                                                                |
| White on black                         | `mono/logo-white.svg`                                                                |
| Very small black print                 | `mono/logo-black-tiny.svg` (live wire only)                                          |
| Symbol without the name                | `mark/mark-filled.svg`, `mark/mark.svg`, `mark/mark-black.svg` and others in `mark/` |
| Name without the symbol                | `wordmark/wordmark.svg`                                                              |
| Browser tab                            | `apps/web/public/favicon.svg`, `apps/web/public/favicon.ico`                         |
| iOS app icon                           | `ios/layers/` (see section 7)                                                        |

**Default to the filled logo.** Next to the name, the line mark can read as an "X" ("Xfio"). The filled tile prevents that. It also matches the app icon.

## 4. Colour

| Token                    | Value                             | Use                                                                                                                 |
| ------------------------ | --------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Primary, light theme     | `#0069A8`                         | Logo, wordmark, links and buttons on white. Contrast with white: 5.9:1                                              |
| Primary, dark theme      | `#00BCFF`                         | Logo and accents on dark. Contrast with `#061822`: 8.3:1. With white: only 2.2:1, so don't use it for text on white |
| App icon gradient, light | `#2CC5FF` top to `#0084D1` bottom | iOS app icon only                                                                                                   |
| App icon gradient, dark  | `#12384C` top to `#061822` bottom | iOS app icon only                                                                                                   |

The unlit wire is always the same colour as the live wire at lower opacity:

| Background        | Live                            | Unlit | Unlit as a solid colour     |
| ----------------- | ------------------------------- | ----- | --------------------------- |
| White             | `#0069A8`                       | 32%   | `#ADCFE3`                   |
| Dark `#061822`    | `#00BCFF`                       | 32%   | `#044C69`                   |
| `#0069A8`         | `#FFFFFF`                       | 45%   | `#73ACCF`                   |
| App icon gradient | `#FFFFFF`, or `#00BCFF` in dark | 48%   | none, it sits on a gradient |

On the web the logo is flat: no gradient, shadow or glow.

In code these are `colors`, `unlitOpacity` and `iconBackgrounds` in `src/mark.ts`. The web app uses its theme's `--primary`, which has the same two values.

## 5. SVG paths

All paths are filled outlines, with no strokes, masks or fonts. They live in `src/mark.ts` (`paths`, `lockups`, `filledLogo`, `appIcon`), which the web app, the Open Graph images and the iOS icons are built from. The files in `logo/`, `mark/`, `mono/` and `wordmark/` are the same drawings as standalone SVGs.

## 6. Layout rules

- **Clear space:** keep at least a quarter of the symbol's height free on every side.
- **Smallest size on screen:** filled logo 24 px high, line logo 32 px high. Below that, use the symbol alone.
- **Favicon:** `apps/web/public/favicon.svg` is a simplified drawing for 16 to 32 px. It drops the lower unlit wire and thickens the live one. Don't use it larger than 48 px.
- **Print:** use `mono/logo-black.svg` when the symbol is at least 8 mm high. Below that, use `mono/logo-black-tiny.svg`, because the thin outlines may not print cleanly on a label printer.
- **Label printers print black only.** Never send the 32% version to one.

Don't:

- recolour the wires separately, or give the letters different colours
- rotate, mirror, stretch or outline the logo
- square off the rounded ends
- change the spacing between symbol and name
- put the blue logo on a photo or a mid-tone background; use the white or black version

## 7. iOS app icon

**The 3D look is not in the artwork.** Since iOS 26 the system draws it, using a material called Liquid Glass: edge highlights, translucency and shadow, and the rounded corner shape. Supply flat layers and let Icon Composer and iOS add the rest. Never bake highlights, shadows or rounded corners into the files.

The app icon wires differ slightly from the web tile: the unlit wire is cut parallel to the live one where they cross. That is intended. Use the files in `ios/`.

Steps:

1. Open Icon Composer (Xcode > Open Developer Tool > Icon Composer) and save a new file as `AppIcon`.
2. Drag in the two folders from `ios/layers/`. They become two groups. `1-unlit` must be behind `2-live`.
3. Set the background to a gradient from `#2CC5FF` (top) to `#0084D1` (bottom).
4. Set the unlit layer to 48% opacity. Keep both layers white.
5. For the dark appearance, vary the background to `#12384C` to `#061822` and both layers' fill to `#00BCFF`. Keep the unlit layer at 48%.
6. For the mono appearance, keep the live wire white and the unlit wire at 48%, then check the clear and tinted previews.
7. Leave Specular on Automatic and use a light shadow. These are starting points: check them on a real device and make sure the unlit wire is still visible.
8. Add the file to the Xcode project and set the target's App Icon name to `AppIcon`. Xcode generates flat icons for older iOS versions.

`ios/preview-light-1024.png` and `ios/preview-dark-1024.png` show the flat design with no system effects. Use them as a reference, or for places that need a flat square image.

The layers are in `ios/layers/`. Their paths are `paths.iconLive` and `paths.iconUnlit` in `src/mark.ts`.

Apple's guide: https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer

## 8. In this repository

- `pnpm --filter @workspace/brand generate` writes the Open Graph images (`apps/web/public/og.png`, `og/`), `apps/web/public/site.webmanifest` and the flat iOS icons in `apps/ios/.../AppIcon.appiconset` (light, dark and tinted) from `src/mark.ts`.
- The favicons and manifest icons in `apps/web/public` (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`) are copied from the brand delivery as they are.
- The web header uses `BrandMark` (`apps/web/src/components/brand-mark.tsx`): the filled logo, with the wordmark in the theme's `--primary` so it follows light and dark.
- The Liquid Glass icon (section 7) is built in Icon Composer on a Mac; the flat PNGs cover older iOS versions until then.

## 9. Not decided yet

Ask before inventing these:

- typeface for the interface (the mockups used Geist, as a placeholder)
- secondary, neutral, success and error colours
- tone of voice
- trademark check for the name and symbol

## 10. Check before you finish

- [ ] The name is lowercase everywhere people see it, including the App Store and page titles.
- [ ] The website header uses the filled logo.
- [ ] The logo is #0069A8 on light and #00BCFF on dark, with white wires in the tile.
- [ ] Labels print in pure black.
- [ ] The iOS layers contain no effects, background or rounded corners.
- [ ] The favicon is recognisable at 16 px.
