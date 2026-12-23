# comp0 documentation app

The docs app runs React Router RSC Framework Mode on Cloudflare Workers. Route content and Shiki highlighting are server components; the shell, live examples, copy button, previews, and lesson pager are client islands. The server sends only a compact navigation and search index to the shell.

Component pages are generated from `src/content/catalog.ts`, and the GenUI reference under `/genui` from `src/content/genui.ts` plus the catalog data in `src/content/genui-reference.json`. The live and displayed example for a component is the same source file under `src/examples/cases`. The GenUI overview renders the seat calculator from `src/examples/genui` and displays those same files. The JSX composition guide displays the forecast lab’s source. The browser JSON renderer page hosts the recorded JSON responses.

The GenUI examples gallery at `/genui/examples` lets readers send a sample prompt, watch the simulated assistant stream a working interface, and replay the conversation. The prompts, assistant messages, and generated JSX or JSON live together in `src/examples/genui/gallery/examples.ts`. Its Playwright suite exercises each response and can refresh the gallery card images from those same interactions. After building the docs, run `UPDATE_GENUI_PREVIEWS=1 pnpm test:e2e e2e/genui-examples.spec.ts` from the repository root to regenerate the previews.

The preview stack is pinned exactly in `package.json`. React Router, the Vite React/RSC and Cloudflare plugins, the native compiler, and the `cf` CLI are upgraded as one tested set. Repeat cold-cache, bundle-boundary, Worker preview, and browser checks when updating them.

```sh
pnpm dev
pnpm --filter @comp0/docs build
pnpm --filter @comp0/docs run preview
pnpm --filter @comp0/docs run deploy
```

The Worker is configured in `cloudflare.config.ts` and deployed with Cloudflare's `cf` CLI (beta), not Wrangler. The build writes the Cloudflare Build Output to `.cloudflare/output/v1`, which `vite preview` serves and `deploy` (`cf deploy --prebuilt`) uploads, so build first. Sign in once with `pnpm --filter @comp0/docs exec cf auth login`, or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

The production build verifies that the catalog and Shiki do not enter client assets, examples remain lazy, and every component page plus its variants stays below the former SPA JavaScript budget. `pnpm test:e2e` builds nothing itself: after `pnpm build`, it starts the docs preview and runs the Playwright suite in `e2e/` (hydration, live Select interaction, Connect, and mobile layout); set `DOCS_URL` to point it at an already running server instead. The public Worker is [comp0-docs.horrible.workers.dev](https://comp0-docs.horrible.workers.dev).

## Docs screenshots

Start `pnpm --filter @comp0/docs run preview`, then run these commands from the repository root in another terminal. Use `--base` or `DOCS_URL` to override `http://127.0.0.1:4173`.

```sh
pnpm docs:screenshot --all
pnpm docs:screenshot / components/button --width 800 --out screenshots/mobile
pnpm docs:screenshot --selector "#anatomy" components/select components/menu
pnpm docs:screenshot --browser chromium components/audio-review
```

For trusted local docs, the command uses [Goose Surf](https://github.com/mewhhaha/goose-surf) when it finds `../goose-surf/out/ks-serve`. Build it with `bash build.sh --browser` in the Surf checkout, or set `GOOSE_SURF_DIR` to the directory containing `out/`. Chromium handles remote URLs, missing Surf installations and pages where Surf reports unsupported media. Use `--browser surf` or `--browser chromium` to keep every capture on one engine. Rendering differs between engines, so pin one for pixel comparisons.

`--all` captures every component page in parallel under `screenshots/` and shares built assets across Surf processes for that run only. The Playwright and Vitest browser projects keep their own browser settings.
