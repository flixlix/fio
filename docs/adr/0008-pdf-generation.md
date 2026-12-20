# 0008: Printable labels with react-pdf

Status: Accepted, pending a spike, 2026-12-20

## Context

The printable PDF holds label strips that sit above or below the breakers, a QR code, and a table of every circuit and port. Label strips must match DIN module widths to the millimetre (17.5 mm per unit). Options: `@react-pdf/renderer` (TypeScript, runs in the browser), Typst (precise typesetting, a separate language), or headless Chrome (needs a browser runtime on the server).

## Decision

- Generate the PDF with **`@react-pdf/renderer`** in a shared `packages/print`, driven by the same derived data the viewer uses.
- The web app renders it **in the browser**, so it works offline and costs nothing on the server.
- Native apps get the PDF from a server endpoint running the same code on Workers.
- Before building it, run a **spike**: print a strip and check the millimetre accuracy, and confirm react-pdf runs on Workers. If either fails, switch to Typst.

## Consequences

- One rendering code path for web and native apps, in TypeScript.
- The decision becomes final only after the spike.
