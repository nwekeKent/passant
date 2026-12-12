# Project instructions

Follow [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for structure and
conventions:

- New product areas go in `src/features/<feature>/` (pages, components,
  `api/` data hooks, `hooks/` UI logic, `types.ts`, `index.ts` barrel).
- Pages and components never fetch directly; they use the feature's `api/`
  hooks. Route files only render a feature page.
- Files are kebab-case and exports are named.

Before finishing: `pnpm type-check`, `pnpm lint`, `pnpm format:check`,
`pnpm test`.
