# @workspace/illustrations

Every drawing in fio, built from the same parts.

```tsx
<Illustration name="search" play="run" className="w-full rounded-2xl" />
```

`play="run"` plays the drawing once, `"ready"` holds its first frame, and `"still"` (the default) shows the last frame.

## Style

- **Real objects:** switches, ports, labels and phones, front on, cropped by the frame.
- **Quiet objects:** everything is grey except the one thing that matters.
- **One blue wire:** it leads to the answer. Filled dot = on, open ring = off, as in the logo.
- **Flat:** no gradients. A shadow only under things that lie on top.

## Layout

```text
src/
├── palette.css   colours, light and dark
├── motion.css    the keyframes behind play
├── styles.css    one class per material
├── parts/        breaker, rail, port, phone, qr, wire
└── scenes/       one file per drawing, 400 × 225
```

Use a part before drawing a new one.

## iOS

`pnpm --filter @workspace/illustrations generate` renders the intro drawings as layers into the app's asset catalog. `scripts/layers.ts` lists them and `apps/ios/Shared/IntroArt.swift` moves them. Set `FIO_WEB_CHROMIUM` to a Chrome if Playwright has none.
