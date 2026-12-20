# grapher

A static site that charts economic time series (CPI, prices, median income) with d3. Built with SvelteKit (Svelte 5), Tailwind CSS v4, and `adapter-static`.

## Development

```sh
pnpm install
pnpm dev        # dev server
pnpm build      # static build into ./build
pnpm preview    # preview the build
pnpm check      # svelte-check
pnpm lint       # prettier --check + eslint
pnpm format     # prettier --write
pnpm test       # vitest run (unit + component tests, jsdom)
pnpm test:watch # vitest in watch mode
```

Node 22 (see `.nvmrc`) and pnpm 10.

## Deploy (Cloudflare Pages, Git integration)

- Build command: `pnpm build`
- Build output directory: `build`
- Environment variable (if needed): `NODE_VERSION=22`
