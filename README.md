# fio

TanStack Start monorepo with shadcn/ui on UI SDK, managed with pnpm workspaces and Vite+ (`vp`).

## Structure

- `apps/web`: TanStack Start web app
- `packages/ui`: shared shadcn/ui components, styles and utilities (`@workspace/ui`)

## Development

```bash
pnpm install
pnpm dev
```

- `pnpm build`: builds every workspace with `vp run -r build`
- `pnpm check`: formats, lints and type-checks with `vp check`
- `pnpm lint`, `pnpm format`: `vp lint` and `vp fmt` on their own

Lint and format settings live in the root `vite.config.ts`.

## Adding components

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

```tsx
import { Button } from "@workspace/ui/components/button"
```
