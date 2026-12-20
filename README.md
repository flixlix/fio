# fio

TanStack Start monorepo with shadcn/ui on UI SDK, managed with npm workspaces and Turborepo.

## Structure

- `apps/web`: TanStack Start web app
- `packages/ui`: shared shadcn/ui components, styles and utilities (`@workspace/ui`)

## Development

```bash
npm install
npm run dev
```

Other tasks run across all workspaces: `npm run build`, `npm run lint`, `npm run typecheck`, `npm run format`.

## Adding components

Run from the repository root:

```bash
npx shadcn@latest add button -c apps/web
```

Components are placed in `packages/ui/src/components` and imported from the `ui` package:

```tsx
import { Button } from "@workspace/ui/components/button"
```
