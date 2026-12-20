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

## Deploy (Cloudflare Workers, Workers Builds)

- Worker `klp-grapher`, config in `wrangler.jsonc` (static assets only, served from `build`).
- Pushes to `main`: `pnpm build`, then `pnpm exec wrangler deploy`.
- Other branches: `pnpm build`, then `pnpm exec wrangler versions upload` (preview versions).
- Custom domain: `grapher.klptos.org`.

## Data

Series are downloaded by hand, normalized, and committed as JSON under `static/data/` (`<id>.json` per series plus `index.json` with first/last/count). The catalog of series lives in `src/lib/series/catalog.ts`.

```sh
pnpm data:fetch   # re-download everything and rewrite static/data/*.json
```

Sources:

- [FRED](https://fred.stlouisfed.org/) (St. Louis Fed) CSV downloads, no API key: CPI-U (all items, food, shelter; SA and NSA), average egg and gasoline prices, median household income (nominal and real).
- [The Economist Big Mac index](https://github.com/TheEconomist/big-mac-data) (`big-mac-raw-index.csv`, US rows).

Big Mac data: The Economist, MIT (software) / CC BY 4.0 (data) — attribution required. Behind an HTTP proxy, run with `NODE_USE_ENV_PROXY=1 pnpm data:fetch`.

Parsing lives in `scripts/lib/parse.ts` (unit-tested). The app loads series at runtime via `loadSeries` in `src/lib/series/load.ts`.
