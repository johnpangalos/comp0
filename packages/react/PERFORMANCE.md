# React Compiler Performance Review

`@comp0/react` and `@comp0/core` ship JavaScript compiled by the Rust React Compiler through `oxc-transform-react@0.148.0` before `tsgo` emits declarations. The reviewed baseline contains 256 compiled files, including all 210 files compiled by Babel. Run `pnpm test:compiler-conformance` and review `react-compiler-files.json` before changing the compiler pin. The native binding emits fallback code for recoverable bailouts and exposes fatal failures through `result.fatal`; it does not emit recoverable bailout messages.

Compiler configuration targets React 19 and does not depend on `react-compiler-runtime`. The initial rollout uses `panicThreshold: "none"` so functions the compiler cannot safely optimize are skipped instead of failing a package build.

Manual memoization should stay limited to semantic identity, effect dependencies, context provider fanout, or measured hot paths. The compiler is the default memoization layer for ordinary local values, callbacks, and render-prop state objects.

Known hot paths:

- Picker item text registries in `Select` and `Combobox` are ref-backed so mounting many visible options does not cause one parent state update per item.
- `ListBox` caches document-order sorting behind a registry version counter. Keyboard movement reuses the sorted order until an item registers, unregisters, or changes element metadata.
- Overlay roots keep their public state and native dialog/popover lifecycle reconciliation separate, avoiding render-time DOM reads.

React Compiler improves update performance by memoizing React work. It does not reduce DOM event dispatch cost, browser layout or paint work, or the cost of rendering very large DOM trees by itself. Those scenarios still need component-level structure, virtualization, or DOM-specific optimization when measurements justify it.

## DOM State and Roving Tab Stops

Parts render their DOM state; they do not write it after commit (see "DOM state" in `AGENTS.md`). The usual case for imperative syncing is "avoid a re-render", so this section records what both approaches actually cost. Run `pnpm bench` to reproduce: `packages/react/bench/roving-tab-stop.bench.tsx` uses only the public Tabs API, so checking out an older commit and rerunning it measures that implementation.

Numbers below are from headless Chromium running the development React build with the compiler on: 5 repeats after a warm-up, the median per mount, the mean of 10 presses per key press. Compare rows, not absolute times; production builds are several times faster.

| Scenario                             | Tabs | State + subscription: commits / render ms / wall ms | Imperative sync (PR #36): commits / render ms / wall ms |
| ------------------------------------ | ---: | --------------------------------------------------- | ------------------------------------------------------- |
| mount, first tab selected            |  100 | 1 / 3.8 / 4.7                                       | 1 / 4.2 / 7.4                                           |
| mount, first tab selected            | 1000 | 1 / 23.0 / 27.1                                     | 1 / 24.3 / 783.7                                        |
| mount, no tab selected               |  100 | 2 / 4.7 / 5.6                                       | 1 / 2.5 / 4.8                                           |
| mount, no tab selected               | 1000 | 2 / 45.8 / 56.0                                     | 1 / 21.7 / 747.4                                        |
| ArrowRight, selection follows        |  100 | 1 / 1.8 / 2.4                                       | 1 / 1.8 / 8.4                                           |
| ArrowRight, selection follows        | 1000 | 1 / 12.8 / 17.7                                     | 1 / 17.1 / 535.7                                        |
| ArrowRight, controlled value rejects |  100 | 1 / 2.2 / 3.0                                       | 0 / 0 / 0.1                                             |
| ArrowRight, controlled value rejects | 1000 | 1 / 12.7 / 17.0                                     | 0 / 0 / 0.5                                             |

What the numbers say:

- **Imperative sync hides its cost from React.** Render time is about equal, but the imperative version's wall time grows quadratically: every `Tab` ran a layout effect that walked the whole collection, so one commit did O(n²) DOM work. Profiler time never shows it; only wall time does.
- **Fallback stops cost one extra commit.** With no valid selection, the first enabled tab is only known once tabs register after commit, so the subscription renders once more. That is linear and stays small.
- **Imperative sync wins when only focus moves.** When a controlled `value` rejects an arrow move, the imperative version moves `tabindex` without rendering, while the state version re-renders every tab because the stop lives in context. At 1000 tabs that is 17 ms against 0.5 ms. For tab lists this does not matter; a large grid that needs it should give each item its own subscription to "am I the stop?", so only the old and new stop render, rather than writing the DOM.
- **A subscription is only linear if registration is stable.** In an early version, `Tab`'s registration ref callback read `collection` from the context object, so the React Compiler made it depend on the whole context. Every stop move re-registered every tab, and each registration notified the subscription, which recomputed the snapshot: 4.1 s per arrow press and 4.3 s to mount 1000 tabs. Reading `collection` outside the callback fixed it, and the unit test "moves the stop in one commit without re-registering every tab" keeps it fixed.
- **Tabs has since moved to the per-item store.** The "State + subscription" column above is the stop in React state and context. With `useTabStopStore` a rejected arrow re-renders only the two tabs whose answer flips: 1 commit / 0.40 ms render / 1.95 ms wall at 1000 tabs, measured later on a slower machine where "selection follows" took 38.5 ms wall, so compare it with the 17.0 ms above only as an order of magnitude.

### Menubar, ListBox, and GridList

`packages/react/bench/collection-tab-stop.bench.tsx` measures the same move for the collections that render their own items, again through the public API only. Same setup as above; mount rows are the median per mount, arrow rows the mean of 10 presses from a focused first item. Both columns were measured in one session with the same `measure.tsx` (see "Measuring the development build" below). Menubar, ListBox, and GridList use `useTabStopStore`; each family's rows were re-measured together after its switch. Table holds its stop in the DOM instead, and its rows are under "Table" below.

| Family   | Scenario            | Items | Rendered stop: commits / render ms / wall ms | Imperative sync: commits / render ms / wall ms |
| -------- | ------------------- | ----: | -------------------------------------------- | ---------------------------------------------- |
| Menubar  | mount               |   100 | 2 / 8.3 / 9.3                                | 1 / 8.2 / 10.1                                 |
| Menubar  | mount               |  1000 | 2 / 70.8 / 79.7                              | 1 / 68.2 / 607.8                               |
| Menubar  | ArrowRight          |    10 | 1 / 0.04 / 0.11                              | 0 / 0 / 0.05                                   |
| Menubar  | ArrowRight          |  1000 | 1 / 0.15 / 0.85                              | 0 / 0 / 0.5                                    |
| ListBox  | mount, selected     |  1000 | 1 / 20.8 / 23.2                              | 1 / 20.4 / 22.3                                |
| ListBox  | mount, no selection |  1000 | 2 / 20.4 / 24.4                              | 3 / 41.4 / 49.5                                |
| ListBox  | ArrowDown           |  1000 | 1 / 15.2 / 19.2                              | 2 / 14.3 / 18.2                                |
| GridList | mount, selected     |  1000 | 1 / 52.1 / 55.2                              | 1 / 45.9 / 50.2                                |
| GridList | mount, no selection |  1000 | 2 / 51.7 / 57.1                              | 3 / 80.0 / 93.0                                |
| GridList | ArrowDown           |  1000 | 1 / 0.19 / 0.76                              | 1.1 / 27.8 / 35.5                              |

- **Menubar mount was quadratic.** Every trigger's layout effect walked the whole bar, so 1000 triggers took 0.6 s of wall time that Profiler never saw. The subscription is linear, at the cost of one extra commit: with no remembered item the stop is the first enabled trigger, known only after triggers register.
- **ListBox and GridList lose a commit and about half the unselected mount.** The `selected → activeKey` effects are gone, so an unselected mount is two commits instead of three, and the second re-renders only the item that becomes the stop (ListBox 49.5 → 24.4 ms, GridList 93.0 → 57.1 ms wall at 1000). A ListBox arrow press is one commit instead of two.
- **A moving stop re-renders only the items it moves between.** With the stop in React state and context, every trigger reads the context, so one ArrowRight re-rendered all of them: 24.5 ms wall at 1000 triggers and 0.29 ms at 10, with the React Compiler on. `useTabStopStore` keeps the stop outside React state and each trigger subscribes to `useIsTabStop`, a boolean, so a press re-renders the two triggers whose answer flips: 0.85 ms at 1000. The same narrowing makes the mount's second commit cheaper (108.6 → 79.7 ms wall at 1000). GridList arrows move focus only, so they gain the same way (34.0 ms with context → 0.76 ms at 1000 rows). Use it wherever many items read a value a key press moves.
- **ListBox arrows still re-render every option.** Selection follows focus, and every option reads the selected key from context to render `aria-selected`, so each press re-renders all of them whatever holds the stop: 18.6 ms with the stop in context, 19.2 ms with the store, 18.2 ms imperative, at 1000 options. Narrowing it would mean copying the controlled `value` into a store after commit, which the DOM state rules rule out.

### Tree

The same bench measures Tree as a flat tree of leaves, ArrowDown from the first. Tree moved from an `activeKey` in React state and context, synced from the selection by an effect plus an effect after every commit that re-picked the first visible item, to `useTabStopStore` with a collection pass. Items inside a collapsed group register as disabled, so the store never resolves the stop to one. Both columns come from one session, the two implementations alternating over two rounds; the first round is shown, with the second's 1000-item wall time in brackets.

| Scenario            | Items | Store: commits / render ms / wall ms | Context: commits / render ms / wall ms |
| ------------------- | ----: | ------------------------------------ | -------------------------------------- |
| mount, selected     |   100 | 2 / 9.3 / 10.9                       | 2 / 8.9 / 10.5                         |
| mount, selected     |  1000 | 2 / 92.1 / 109.1 (119.0)             | 2 / 86.0 / 100.0 (99.4)                |
| mount, no selection |   100 | 2 / 8.9 / 10.0                       | 3 / 8.1 / 10.9                         |
| mount, no selection |  1000 | 2 / 143.0 / 161.0 (133.6)            | 3 / 84.2 / 231.5 (240.5)               |
| ArrowDown           |   100 | 1 / 0.10 / 0.21                      | 2 / 3.03 / 5.48                        |
| ArrowDown           |  1000 | 1 / 0.33 / 1.29 (1.14)               | 2 / 29.86 / 154.44 (159.53)            |

- **An arrow press re-renders two items instead of all of them.** With the stop in context, every item re-rendered, re-crawled its row text in its registration effect, and the effect after every commit walked every item's ancestors for `[hidden]`: two commits and 154 ms wall at 1000 items. Now the press records the focused item in the store and only the two items whose `useIsTabStop` answer flips render: 1.3 ms. "re-renders only the two tree items the stop moves between, at any depth" in `tab-stop.composition.test.tsx` keeps it that way.
- **An unselected mount is a commit shorter.** The effect that picked the first visible item is gone, so the mount is two commits instead of three (231.5 → 161.0 ms wall at 1000). Its render time is noisy: across four runs of the store version it ranged from 92 to 150 ms, so it is not a regression to read into.
- **A selected mount costs about a tenth more.** Each item now subscribes to the store, seeds itself in render order, and runs a hydration repair, the same per-item hooks ListBox and GridList pay (100 → 109–119 ms wall at 1000). The second commit of every mount, here and before, is the scope's `aria-posinset` order, which re-renders every item once the items register.

Later, `aria-posinset`, `aria-setsize`, and `aria-expanded` moved from layout-effect state to render. The collection pass also records each item's place among its siblings and which items render a group (`TreeShape`), and items read it as their `useSyncExternalStore` server snapshot, so server HTML has all three and hydrating writes none of them ("hydrates without a mismatch or a single attribute write" in `tree/tree.collection-pass.test.tsx`). After that, each group's scope store caches its items' positions once per registration change, so an item's snapshot is a map lookup instead of `order.indexOf` over its siblings, and a change re-renders only the items whose answer moved. Before is the `hasGroup` state plus the scope's `order` state, after is the stores; both columns come from one session, alternating over two rounds, with the second round's 1000-item wall time in brackets.

| Scenario            | Items | Stores: commits / render ms / wall ms | Effect state: commits / render ms / wall ms |
| ------------------- | ----: | ------------------------------------- | ------------------------------------------- |
| mount, selected     |   100 | 2 / 8.8 / 10.6                        | 2 / 9.9 / 11.1                              |
| mount, selected     |  1000 | 2 / 78.1 / 96.1 (96.3)                | 2 / 91.3 / 105.6 (105.7)                    |
| mount, no selection |   100 | 2 / 7.5 / 8.8                         | 2 / 8.7 / 9.5                               |
| mount, no selection |  1000 | 2 / 74.8 / 92.9 (93.7)                | 2 / 85.1 / 102.1 (99.2)                     |
| ArrowDown           |   100 | 1 / 0.10 / 0.22                       | 1 / 0.07 / 0.18                             |
| ArrowDown           |  1000 | 1 / 0.21 / 0.83 (0.94)                | 1 / 0.19 / 0.82 (0.85)                      |

- **A client mount renders about a seventh faster and keeps its two commits.** The bench mounts on the client, where no pass runs: items still learn their positions only once they register, so the second commit re-renders every item as before, but it no longer scans each item's siblings (render 91 → 78 ms at 1000). The commit it saves is the hydration one, which the bench does not measure: the hydrated items' client snapshots already match their server snapshots, so `useSyncExternalStore` schedules no re-render.
- **Arrow presses are unchanged.** Moving the stop touches neither store.

### Carousel

`packages/react/bench/carousel.bench.tsx` mounts a Carousel with Previous, Next, and N slides and clicks Next 10 times, through the public API only. Carousel moved from an `order` array in root state, synced by a layout effect from the collection and read by each slide with `order.indexOf`, to a slides store read with `useSyncExternalStore` (`carousel-shared.tsx`): positions are cached once per registration change, so a slide's snapshot is a map lookup, and slides register from a ref callback instead of an element state plus a layout effect. Both columns come from one session, alternating over two rounds; the first round is shown, with the second's 1000-slide wall time in brackets.

| Scenario | Slides | Store: commits / render ms / wall ms | Root state: commits / render ms / wall ms |
| -------- | -----: | ------------------------------------ | ----------------------------------------- |
| mount    |     10 | 2 / 2.7 / 3.8                        | 3 / 1.6 / 2.4                             |
| mount    |    100 | 2 / 10.9 / 14.1                      | 3 / 8.9 / 11.2                            |
| mount    |   1000 | 2 / 74.3 / 97.4 (100.6)              | 3 / 162.7 / 175.5 (209.5)                 |
| Next     |    100 | 1 / 0.50 / 0.95                      | 1 / 0.76 / 1.18                           |
| Next     |   1000 | 1 / 4.53 / 8.42 (8.69)               | 1 / 9.23 / 11.31 (10.11)                  |

- **Mount is a commit shorter and about half the time at 1000 slides.** Each slide's element state cost a commit, and the root's order sync another that re-rendered every slide with an O(n) `indexOf`: 3 commits and 175–210 ms wall at 1000. Now the first commit renders unnumbered slides, they register from their ref callbacks, and the store's one notification re-renders them with O(1) lookups: 2 commits and about 100 ms. At 10 and 100 slides the difference is within the noise between rounds. "mounts in at most two commits" in `carousel/carousel.slides.test.tsx` keeps it that way.
- **Next stays one commit.** Every slide still reads the current index from context, so a click re-renders all of them, but none re-registers: the registration ref callback depends only on the stable collection ("moves to the next slide in one commit without re-registering every slide"). After each render a slide's layout effect checks that its element still precedes the next slide in the cached order (one `compareDocumentPosition` per slide), so a keyed reorder renumbers the slides even though it registers nothing, as long as the slides re-render. A reorder of memoized slide elements (built once and passed through a `memo` component) renders no slide, so nothing checks and the numbers stay stale, as before this change; there is no `MutationObserver`. re-measured with that check, mount stayed at 2 commits and about 100–113 ms wall at 1000 slides, and Next at 1 commit and 9.5–10.7 ms.
- **Server HTML now has the positions.** The collection pass records the slides ahead of the real ones, so each slide's "N of M", `data-current`, `aria-hidden`, and `inert` are in server HTML and hydrating writes none of them (`carousel/carousel.collection-pass.test.tsx`). The bench mounts on the client, where no pass runs.

### Steps

`packages/react/bench/steps.bench.tsx` mounts Steps with N items (each with a trigger) and N panels, the current step in the middle, then clicks the next step's trigger 10 times (wrapping to the first), through the public API only, once uncontrolled and once under an owner that controls `value` and applies every change. Steps moved from an `order` array in root state, synced by a layout effect from the collection and read by each item with `order.indexOf`, and the current value in context, to two stores read with `useSyncExternalStore`: the ordered collection it shares with Carousel (`internal/ordered-collection.ts`) for each item's `data-step`, and a status store (`steps/steps-shared.ts`) that holds the uncontrolled current step outside React state and answers each item `"current"`, `"completed"`, or `"upcoming"` and each panel whether it is current. A controlled value travels in context instead. Items register from a ref callback and check the cached order after each render, as slides do. Both columns come from one session of 4 alternating pairs (old Steps, then the stores); the table shows pair 1 at 10 and 100 items and the median of the 4 pairs at 1000, and the controlled row lists every pair.

| Scenario              | Items | Stores: commits / render ms / wall ms | Root state + context: commits / render ms / wall ms |
| --------------------- | ----: | ------------------------------------- | --------------------------------------------------- |
| mount                 |   100 | 2 / 16.6 / 21.9                       | 3 / 22.1 / 24.4                                     |
| mount                 |  1000 | 2 / 162.2 / 196.9                     | 3 / 293.4 / 324.4                                   |
| next step             |   100 | 1 / 0.26 / 0.53                       | 1 / 4.46 / 5.82                                     |
| next step             |  1000 | 1 / 0.82 / 2.52                       | 1 / 28.27 / 36.66                                   |
| next step, controlled |   100 | 1 / 16.1 / 18.7                       | 1 / 14.3 / 16.2                                     |
| next step, controlled |  1000 | 1 / 152 / 178.5                       | 1 / 147 / 163.3                                     |

Controlled wall ms at 1000 items, pairs 1–4: stores 192.5, 178.2, 174.9, 178.8 (mean 181.1); old Steps 162.2, 164.4, 186.8, 154.5 (mean 167.0).

- **An uncontrolled step change renders only what it flips, in one commit.** With the current value in context, every item, trigger, and panel re-rendered on each click: 34–39 ms wall at 1000 items. Now the click updates the status store in the same event as the root's state, so it re-renders the item and panel it leaves, the ones it reaches, and their triggers: 2.2–3.0 ms. "re-renders only the items, triggers, and panels whose status changes" and "moves the current step in one commit without re-registering any item" in `steps/steps.positions.test.tsx` keep it that way.
- **A controlled step change re-renders every part, as before, and is about 8% slower.** The owner's re-render renders every item, trigger, and panel in both versions, so the per-part cost decides this row: each part now runs more hooks (two store subscriptions per item and one per panel, the composed registration ref, hydration repair on items and triggers, and the order check). The controlled value travels in context and each part derives its status from it in the same render, so no commit shows a value the root did not render, including transitions, StrictMode, and switching between controlled and uncontrolled ("every commit agrees with the value Steps rendered"). Two choices already narrowed the gap: `StepsItem` is one component instead of a thin wrapper around a part, which cost about 30 ms here, and the trigger composes its ref with `composeRefs` (memoized by the compiler) instead of `useComposedRefs`. Other cuts, each measured alternating with the old Steps in one session: stable `getSnapshot` closures for the status subscriptions bought nothing; dropping the item and trigger hydration repair and the order check bought about 5 ms but both are needed; reading the panel's current value from a separate value context instead of a subscription bought nothing at this size and made the uncontrolled click 5–6 ms; `composeRefs` for the item's registration ref re-registers every item on each render (2 commits and about 3.9 s per click) and is not usable. A controlled value that rejects a change renders no item.
- **Mount is a commit shorter.** The element state cost a commit and the root's order sync another; now items register from their ref callbacks and the store's one notification renders their positions: 2 commits instead of 3 at every size, and about 40% less wall time at 1000 items. "mounts in at most two commits" keeps the commit count.
- **Server HTML now has the positions.** The collection pass records every value ahead of the real items, so `data-step` and `data-completed` are in server HTML on items and triggers, and hydrating writes none of them (`steps/steps.collection-pass.test.tsx`). Steps' seed (`createStepsSeed`) moves a value recorded again to the end, so duplicate values number in server HTML as the client numbers them, where the last duplicate's element is the registered one. Before, server HTML had no `data-step` at all. The bench mounts on the client, where no pass runs.
- **Carousel is unchanged on the shared store.** Measured alongside the first Steps version, its mount stayed at 2 commits and 103–112 ms wall at 1000 slides, and Next at 1 commit and 10–13 ms, within the noise of its rounds there.

### Inventory focus reset

`packages/react/bench/inventory-and-genui.bench.tsx` removes the focused item (the tab stop) from a controlled Inventory layout, through the public API only. Inventory moved from a layout effect that reset the focused value after commit to a reset during render. Medians of 7 runs; both columns come from one session, alternating over two rounds; the first round is shown.

| Scenario            | Items | Render-time reset: commits / render ms / wall ms | Layout effect: commits / render ms / wall ms |
| ------------------- | ----: | ------------------------------------------------ | -------------------------------------------- |
| remove focused item |    10 | 1 / 1.0 / 1.3                                    | 2 / 2.0 / 2.5                                |
| remove focused item |   100 | 1 / 5.2 / 6.7                                    | 2 / 14.2 / 16.8                              |
| remove focused item |   400 | 1 / 21.4 / 24.8                                  | 2 / 44.1 / 52.9                              |

- **Removing the focused item is a commit shorter and about half the time.** The layout effect committed a render with no tab stop and then re-rendered every item to restore it; the reset during render reaches the same state before React commits. Mount is one commit either way and within the noise between rounds.
- **GenUI's callbacks cost nothing either way.** The same file re-renders a GenUI host with new inline `onAction`, `onStateChange`, and `onError` functions: one commit per host render before and after the move from a latest-ref helper to `useEffectEvent`.

### TagGroup

TagGroup moved from an `activeKey` in `TagList` state and context, set from each tag's registration, to `useTabStopStore` with each `Tag` reading `useIsTabStop`. Selection is multiple and never chooses the stop, so the store resolves it from the tag that last held focus, else the first enabled tag. Same bench and setup as above; the two columns were measured back to back in one session, alternating twice, and the second pair was within 0.4 ms of the first except the context column's unselected mount at 1000 (67.9 ms wall).

| Scenario            | Tags | Store: commits / render ms / wall ms | Context: commits / render ms / wall ms |
| ------------------- | ---: | ------------------------------------ | -------------------------------------- |
| mount, selected     |  100 | 2 / 5.6 / 6.4                        | 3 / 6.5 / 7.4                          |
| mount, selected     | 1000 | 2 / 47.1 / 55.1                      | 3 / 60.9 / 69.4                        |
| mount, no selection | 1000 | 2 / 45.6 / 53.3                      | 3 / 54.2 / 61.7                        |
| ArrowRight          |  100 | 1 / 0.06 / 0.18                      | 2 / 1.44 / 1.88                        |
| ArrowRight          | 1000 | 1 / 0.20 / 0.80                      | 2 / 14.19 / 20.53                      |

- **An arrow press re-renders two tags in one commit.** With the stop in context, every tag re-rendered on each press, and the state setter each tag's registration called scheduled a second commit: 20.5 ms wall at 1000 tags. With the store, only the tag the stop leaves and the one it reaches render: 0.80 ms. "re-renders only the two tags the stop moves between" in `tab-stop.composition.test.tsx` keeps it that way.
- **Mount loses a commit.** Registration no longer sets state; the second commit is the store's, rendering only the tag that becomes the stop once tags register. Server HTML now has that stop too, through the collection pass, where before it had none.

### Table

The same bench measures Table, whose items are cells: a header row and body rows of four (1000 is a header plus 249 rows). Arrow rows press ArrowDown from the first body cell, and Table has no selection, so its mount rows (the bench's "mount, no item selected") have no remembered cell. Three implementations, each run with the same command:

- **DOM stop**, the current Table (`table/table-dom.ts`): cells render their initial `tabIndex` once and never change it, the handlers move the attribute, each cell repairs its own content when its element attaches, and one `MutationObserver` repairs the one-stop invariant after content changes.
- **Store**, the previous Table: `useTabStopStore`, each cell rendering `useIsTabStop`.
- **Context**, the one before it: an `activeKey` in React state and context plus a layout effect writing `tabIndex`.

The store and context columns come from one earlier session, the one of the table above; the DOM column was measured later, in three runs whose first is shown, and its 1000-cell mount ranged from 23.2 to 25.0 ms wall across them, so treat a gap of a few percent between columns as noise.

| Scenario  | Cells | DOM stop: commits / render ms / wall ms | Store: commits / render ms / wall ms | Context: commits / render ms / wall ms |
| --------- | ----: | --------------------------------------- | ------------------------------------ | -------------------------------------- |
| mount     |   100 | 1 / 1.8 / 2.2                           | 2 / 1.9 / 2.4                        | 2 / 2.1 / 2.5                          |
| mount     |  1000 | 1 / 18.6 / 23.5                         | 2 / 19.1 / 23.6                      | 2 / 21.1 / 26.0                        |
| ArrowDown |   100 | 0 / 0 / 0.04                            | 1 / 0.06 / 0.15                      | 1 / 0.12 / 0.33                        |
| ArrowDown |  1000 | 0 / 0 / 0.09                            | 1 / 0.07 / 0.58                      | 1 / 1.06 / 2.88                        |

- **A Table arrow press renders nothing.** The handler writes two attributes and moves focus, so React does not commit: 0.09 ms wall at 1000 cells, against 0.58 ms with the store, which re-rendered the cell the stop left and the one it reached, and 2.88 ms with context, which re-rendered every cell. "moves the table stop without rendering any cell" in `tab-stop.composition.test.tsx` keeps it that way. The bench's synchronous `act` returns before the observer runs; a one-off harness (not in the repo) that timed ArrowDown from the keydown until the observer's microtask had run put it at 0.5 to 0.7 ms median wall at 1000 cells (0.1 to 0.5 ms at 100) over three runs of 20 presses, at Chromium's 0.1 ms timer resolution. That pass writes nothing: it reads the owned elements at 0 and repairs only the stop's cell and the cells its mutation records name, with `querySelectorAll` and `closest` and no layout reads.
- **Mount is one commit.** The table puts the stop on the first cell in the DOM from its ref callback in the same commit, instead of re-rendering once cells register, so a mount is one commit instead of two, at about the same wall time (23.5 ms at 1000 cells against 23.6 with the store and 26.0 with context). Server HTML still has the stop, because cells record themselves in render order on the server and while hydrating.
- **Consumer widgets at 0 stay linear.** Each cell's ref callback repairs its own content as its element attaches, which reads only that cell unless the cell carries a 0. A cell carrying a 0 (a consumer widget rendered with `tabIndex={0}` as a body cell's one widget) looks for another owned 0 in the siblings after it before those before it, so a commit attaching many such cells finds each next one's 0 at once. The "Table, widgets at tabIndex 0" bench family mounts that table: 26.2 to 26.8 ms wall at 1000 cells over three runs, against 23.2 to 25.0 ms for the plain table in the same runs; its ArrowDown, which moves between widgets, takes 0.32 to 0.33 ms wall at 1000 cells and still renders nothing. The observer's pass is linear in its records too: a node is new when it or an ancestor is in a set of the added nodes, so a commit that swaps the content of 400 cells costs one walk up per record instead of 400 × 400 `contains` calls ("stays linear in its records" in `table-dom.test.ts`).

### Collection pass against a root tab stop

With nothing selected, no item can hold the stop until one registers, which leaves server HTML without a tab stop. Two fixes were measured on ListBox: a collection pass, where the options are collected ahead of the real ones on the server and while hydrating (`internal/collection-pass.tsx`), and the root as the stop (`tabIndex={0}` on the listbox until an option registers, then `-1`). The pass was kept and rolled out to GridList and TabList, with Menubar triggers recording themselves in render order; the root stop was removed. In the development build the root stop also made the unselected mount walk the root's children in its second commit (45.5 to 54.4 ms wall at 1000 options). Both were built from the same entry as production bundles (React production build, React Compiler on, minified), the root-stop variant from the commit before the prototype. Hydration ran in headless Chromium through `pnpm bench`, timed from `hydrateRoot` until the list settled and laid out, variants alternating over 4 rounds; server render is `renderToString` in Node with `NODE_ENV=production`, 3 runs of 200 samples. Cells are the median with the range across rounds, in ms. The harness was a one-off and is not in the repo.

| Scenario                  | Options | Hydration, pass  | Hydration, root stop | Server, pass | Server, root stop |
| ------------------------- | ------: | ---------------- | -------------------- | ------------ | ----------------- |
| Nothing selected          |     100 | 1.3 (1.0–1.5)    | 1.4 (1.0–1.4)        | 0.37–0.48    | 0.32–0.35         |
| Nothing selected          |    1000 | 16.8 (12.5–18.0) | 15.2 (12.0–16.1)     | 3.6–5.1      | 3.5–3.8           |
| Selected option           |    1000 | 14.6 (10.3–15.0) | 12.8 (8.2–14.0)      | 3.9–5.3      | 2.8–4.3           |
| `value` matches no option |    1000 | 14.0 (12.5–17.7) | 16.6 (13.1–18.3)     | 4.1–5.2      | 4.0–4.3           |

- **The pass costs little in production.** Hydration differs by about a tenth at 1000 options, inside the spread between rounds, and not measurably at 100. Server render is up to about 1 ms slower at 1000. The 25–30% hydration cost first measured in jsdom with the development build does not carry over.
- **Only the pass is correct when the value matches no option.** Its server HTML has one tab stop in every scenario; the root-stop HTML has none in that one until hydration.
- **Unmounting a large ListBox was slow before either variant.** At the time of this comparison, `root.unmount()` in the production build took about 2 ms at 100 options, 15–70 ms at 300, and 0.6 s (selected) to 1.9 s (nothing selected) at 1000. The collection store's teardown is now measured separately below.

### ListBox teardown

When a ListBox owner unmounts, its options unregister in layout-effect cleanup while the option snapshots are still subscribed. An unregistration invalidates the resolved tab stop. With no selection, its next read sorts the remaining collection, so each option removed triggers a progressively smaller sort. With a selection that survives until the last option, each notification instead uses the selected key, but still walks the remaining subscriptions. Ending the owner's tab stop notifications in its layout cleanup removes both costs. Removing an option from a mounted ListBox still updates the stop.

`pnpm bench packages/react/bench/collection-tab-stop.bench.tsx -t 'measures ListBox'` measures unmount alongside mount and keyboard moves. In a separate minified production Chromium run, hydrating and settling before timing `root.unmount()` gave these medians with no selection:

| Options |     Before |  After | Document-order comparisons before → after |
| ------: | ---------: | -----: | ----------------------------------------: |
|     100 |     9.2 ms | 0.6 ms |                                 4,851 → 0 |
|     300 |    55.9 ms | 1.5 ms |                                44,551 → 0 |
|   1,000 | 1,595.1 ms | 5.6 ms |                               498,501 → 0 |

### Filtering and removing large collections

`pnpm bench collection-updates` measures controlled Autocomplete queries and removal of whole components. Filtering keeps the options ending in 9, then clearing restores the rest. The same option elements are passed on both updates. Each cell below shows median wall time in milliseconds across five samples after warmup, with 1,000 items in headless Chromium 160.0.8195.7. The baseline is `69dd9b1`.

| Operation                       | Development before → after | Production before → after |
| ------------------------------- | -------------------------: | ------------------------: |
| Autocomplete, narrow to 100     |               103.0 → 10.4 |                77.2 → 5.0 |
| Autocomplete, restore all 1,000 |             1,174.9 → 33.8 |             1,069.6 → 7.8 |
| Remove Tree                     |              1,641.7 → 5.9 |             1,408.6 → 2.4 |
| Remove Carousel                 |              1,603.3 → 3.5 |             1,424.9 → 1.1 |
| Remove Steps                    |              1,641.9 → 2.9 |             1,401.9 → 1.1 |

The checked-in bench uses development React. A separate minified Vite build ran the same cases with the React Compiler enabled and `flushSync` in place of `act`. Production times cover the synchronous update or unmount through React's commit, excluding paint. The table uses the first baseline and final build. A second baseline measured 1,190.1 ms to clear the filter. Two earlier runs of the fix measured 6.2 and 5.4 ms before a lint edit to the cleanup hook. At 100 options the first baseline and final build took 5.3 and 1.7 ms to clear the filter.

- Autocomplete keeps focus in the input by default. The options now skip the unused tab stop subscription, which previously sorted the changing list for each option added or removed. With `disableVirtualFocus`, options still subscribe so Tab enters the list on the right item.
- Tree, Carousel and Steps share an ordered collection. Its owner now pauses notifications before children unregister, so removing the component makes no document-order comparisons. Removing individual children from a mounted owner still updates sibling positions. The development Profiler reported zero render time for unmount both before and after the change.

### Inventory drag

`packages/react/bench/inventory-drag.bench.tsx` drags the last item of a dense 20-column Inventory through the public API (pointer events on its move handle) and reports the medians of 5 runs per pointer move, with before and after in one session. "Within one cell" sends moves that stay in the cell the item already resolved to; "between cells" moves into a different cell each time.

| Scenario             | Items | Before: commits / render ms / wall ms | After: commits / render ms / wall ms |
| -------------------- | ----: | ------------------------------------- | ------------------------------------ |
| drag within one cell | 1,000 | 0.1 / 0.0 / 4.3                       | 0 / 0.0 / 0.02                       |
| drag within one cell | 2,000 | 0.1 / 0.0 / 5.4                       | 0 / 0.0 / 0.02                       |
| drag within one cell | 4,000 | 0.1 / 0.0 / 21.2                      | 0 / 0.0 / 0.02                       |
| drag between cells   | 1,000 | 1 / 30.3 / 35.2                       | 1 / 32.6 / 38.7                      |
| drag between cells   | 2,000 | 1 / 73.9 / 88.5                       | 1 / 79.9 / 95.1                      |
| drag between cells   | 4,000 | 1 / 167.7 / 208.1                     | 1 / 210.7 / 259.1                    |

- **A move inside one cell no longer resolves the layout.** The pointer handler returned a new proposal for every event and ran the resolver (and `canChange`) each time; it now skips a step that equals the last resolved one while the grid and `canChange` are unchanged. "resolves each snapped proposal once and again when the veto changes" in `inventory.pointer.test.tsx` keeps it that way.
- **A move between cells is dominated by React, not by collision work.** The resolver alone takes about 2.2, 9 and 39 ms in Node for 1,000, 2,000 and 4,000 items, but one commit re-renders every item (31, 68 and 168-258 ms of render time), and repeated sessions vary by more than the resolver's share. An occupancy grid in `resolveInventoryLayout` cut the resolver to 0.3, 0.2 and 0.7 ms and matched the pairwise resolver on 300 random layouts, but the per-move wall time stayed within that noise, so it was not kept. The "after" column for between cells is the same resolver and shows the run-to-run spread.

### Measuring the development build

React's development build captures an owner stack (an `Error` plus `console.createTask`) for every JSX element, but only for the first 10,000 elements after a render that starts more than a second after the last reset. A 1000-row GridList mount creates about 3,000 elements, so whether a sample paid for stacks depended on how long the previous samples took: the same code measured 16 ms or 56 ms wall depending on what ran before it, which first looked like a 3× regression from the tab stop subscription. `measure.tsx` now resets that counter before every measurement, so each sample costs what one fresh interaction would. Absolute numbers recorded before this change (the Tabs table above) may include samples that skipped stack capture; compare rows measured in the same session.

### GenUI JSON streaming

`pnpm bench packages/react/bench/genui-streaming.bench.tsx` streams a JSON Stack of 400 or 800 Text components into `GenUI` in 128-byte chunks, with one, four, or eight chunks committed per frame, and reports the Profiler's commits and render time for the whole stream. The renderer publishes the first chunk immediately and then the latest prefix once per frame, so a burst of chunks validates once instead of once per chunk. A final response (`streaming` false) always validates immediately. Check out an older commit and rerun the same file to compare.

Coalescing reduces the number of validations during bursts. A stream delivering one prefix per frame still reparses the accumulated string on each frame. A stateful reader could retain closed subtrees, and incremental validation could reuse them once it can also replay their node-budget, binding, and expression contributions in document order. This would benefit slower streams as well, at the cost of more parser and validator state and coverage for incomplete tokens, duplicate keys, and replacement responses.

## Bulk updates and interactive marks in next.31

Compared with `fbd56a7` in Chromium 160 with production React 19.3.1 and the React Compiler. Each row is a median of five paired samples after warmup, alternating builds in separate pages in one browser. The dense graph uses three samples. Timings cover synchronous React work or, for pointer moves, the time to the relevant attribute change. They exclude paint. The harness compared normalized DOM hashes or target attributes. Other host workloads varied during the run.

### Remove the first 450 of 500 keyed items

The owner stays mounted. Registration invalidates cached order immediately. Each owner publishes its final order once per batch in a layout effect, including when a descendant alone changed. Core collection subscribers still receive individual changes. A full teardown was already optimized in the comparison build.

| Component                                            | Before (ms) | After (ms) |
| ---------------------------------------------------- | ----------: | ---------: |
| Steps                                                |       218.6 |        2.1 |
| Combobox, open with auto-highlight and a fixed query |       220.7 |        2.5 |
| Tree, flat leaves                                    |       339.5 |        4.1 |
| GridList                                             |       168.4 |        2.4 |
| Connect, output ports on one card                    |       337.5 |        5.6 |
| Carousel                                             |       162.2 |        2.8 |
| Tabs                                                 |       204.7 |        4.1 |
| Menubar                                              |       188.5 |        4.3 |
| ListBox                                              |       206.5 |        4.8 |
| TagGroup                                             |       194.3 |        7.0 |
| Feed                                                 |         7.2 |        2.2 |
| Comparison                                           |         7.4 |        2.4 |
| Citations                                            |         9.7 |        5.4 |

Restoring the 450 ListBox items went from 267.3 to 16.8 ms. Initial mount costs varied. At 500 items Carousel went from 7.6 to 10.3 ms, ListBox from 23.7 to 25.5 ms, and Connect from 383.9 to 30.5 ms. Typing a filter is a different workload. Filtering 1,000 Combobox options without auto-highlight took 10.5 and 10.6 ms.

### Layout, navigation and streaming

Sankey layout indexes links by endpoint. A node is ready once its last predecessor has been visited, so each link contributes once to the longest path. The graph below has 200 layers of ten nodes and all 100 links between adjacent layers. The time includes validation and mounting the SVG.

Interactions use 1,000 items and average ten actions after two warmup actions per sample. Items subscribe to their own focus, selection or active status. TreeGrid adjusts consumer widgets in the two affected rows. Inventory indexes entries by value and uses a sparse occupancy map for single-cell grids. Multi-cell items keep the rectangle overlap checks.

| Workload                             | Before (ms) | After (ms) |
| ------------------------------------ | ----------: | ---------: |
| Sankey, 2,000 nodes and 19,900 links |      3175.4 |      126.5 |
| TreeGrid arrow                       |       18.13 |       1.26 |
| Inventory arrow                      |       19.08 |       1.24 |
| Inventory drag across cells          |       40.41 |      15.99 |
| Combobox arrow                       |        7.55 |       0.74 |
| ListBox arrow                        |        7.65 |       0.88 |
| Tabs arrow                           |        6.87 |       0.72 |
| Carousel Next                        |        3.62 |       0.53 |
| Interactive bar arrow                |        4.56 |       0.69 |
| Interactive bar hover                |        9.26 |       1.35 |
| GenUI JSON stream, 400 Text children |       137.3 |       49.9 |

The stream adds four children per simulated frame to one Stack. Times sum all 100 updates without the wait between frames. The built-in catalog reuses finished parser objects and validated leaves without bindings or expressions. The final document is validated in full.

Run `pnpm bench collection-updates` to exercise ListBox removal and restoration and dense Sankey mounts at 100, 500 and 1,000 items in the development Profiler build. Absolute timings differ from the production measurements above.

## Selection, formatting and graph validation in next.32

The comparison starts at `1e07f58` (next.31). Production builds ran in alternating order after warmup. Each row gives the median of 5–17 samples on a shared host. Browser measurements cover synchronous React work in Chromium, excluding paint. Server measurements use Node 24.12.0. Treat sub-millisecond results as approximate.

| Operation                                               | next.31 (ms) | next.32 candidate (ms) |
| ------------------------------------------------------- | -----------: | ---------------------: |
| RangeCalendar example, warm server render               |         3.86 |                   0.54 |
| ListBox, 3,000 disabled options, server render          |       110.11 |                  18.93 |
| Tree, select one of 500 flat leaves                     |         6.05 |                   0.45 |
| Select, one typeahead key with 1,000 options            |         8.05 |                   0.79 |
| Autocomplete with ListBox, one arrow with 1,000 options |        10.17 |                   1.05 |
| Sankey, forward links                                   |         58.1 |                   47.2 |
| Sankey, shuffled links                                  |        673.5 |                   57.4 |
| Sankey, reversed links                                  |        958.6 |                   56.2 |
| TreeGrid, 1,500 levels                                  |        146.9 |                   39.0 |
| Connect, 2,000 pairs                                    |        640.4 |                  201.9 |
| Inventory, drag among 1,000 two-column cards            |        36.05 |                  10.95 |

The Sankey rows use the same 1,000 nodes and 9,900 links. Reversing the input order used to trigger repeated searches through the growing graph. Validation now checks node order first, then uses a topological traversal when needed. Cyclic graphs still follow input order to preserve which links get dropped. Run `pnpm bench collection-updates` for the forward and reversed cases in the development Profiler build.

Interaction samples average ten actions after two warmup actions. Subscribing each item to its selected state adds setup work. The 500-leaf Tree took 15.6 ms to mount before and 21.6 ms after. Controlled updates still follow the parent’s accepted value. The selection composition tests check rejected proposals, resets, virtual focus and which siblings rendered.

Date labels reuse formatters across cells and renders. A collection seed records its first enabled item as items arrive, including when a later boundary supplies the first enabled option. Enabled lists already found their first option quickly. Inventory indexes rectangles up to 64 cells per item and falls back to rectangle scans for larger spans or unsafe grid dimensions.

## Server imports and large collections in next.33

Node loads one bundled React entry instead of following 583 package modules. The browser entry still exposes the individual modules to bundlers. Both entries share React and core as external dependencies and expose the same 378 names. The Node bundle adds about 256 kB to the compressed package download.

| Operation                                                               | next.32 (ms) | next.33 (ms) |
| ----------------------------------------------------------------------- | -----------: | -----------: |
| Node import, React and the server renderer already loaded               |       321.60 |        36.84 |
| Import through first Button HTML                                        |       326.63 |        41.84 |
| Full Node process through one Button and exit                           |       394.16 |       114.72 |
| GridList mount, 500 rows                                                |         6.50 |         9.50 |
| GridList pointer down through selected attribute change                 |         6.20 |         1.70 |
| Tree mount, 500 open folders with one child each                        |        60.40 |        66.50 |
| Tree collapse one folder                                                |        21.23 |         2.21 |
| Tree expand one of 500 closed folders                                   |        22.44 |         1.54 |
| CheckboxGroup receive an equal one-value array with 500 stable children |         6.80 |         0.40 |
| TextReview mount with 500 shifted notes over ten repeating verbs        |        23.60 |         2.10 |
| TextReview refresh with 500 shifted unique numbers                      |         3.50 |         3.40 |
| Table ArrowDown, 500 rows of four cells                                 |         0.56 |         0.23 |
| Sankey with a final cyclic link, 500 nodes and 4,900 reversed links     |       217.70 |        20.90 |

Node 24.12.0 ran both packed versions in alternating order over 15 fresh processes after warmup, with the persistent compilation cache disabled. Warm Button renders took about 0.04 ms in either package. All 147 docs examples produced identical HTML across the two next.33 entry points.

Production Chromium timings exclude paint. The mouse comparison used 35 clicks and checked focus, selection and the one tab stop. Other browser rows use medians of five or seven samples after warmup. Interaction samples average ten actions each. The shared host had variable load, especially when removing most rows at once. Run `pnpm bench selection-and-quotes` to check the component workloads in the development Profiler build.

Tree and GridList pay for subscriptions on mount so unchanged rows can skip repeated updates. Controlled value changes still commit before child layout effects. TextReview first tries the original offset, skips indexing unique quotes and indexes repeated short quotes with complete context within a bounded per-passage budget. A header inserted above the passage shifts every anchor in these tests. The Sankey result depends on the order of the links. Once a backward link is accepted, later links still require the ordered cycle checks.

## Result replacement, branch visibility and controlled groups in next.34

Production Chromium medians in milliseconds, including layout for updates and excluding paint. Each run alternated the next.33 source and the candidate after a warmup pair. The TagPicker and TreeGrid rows use five pairs and the controlled groups use seven. Repeated interactions average ten actions after two warmup actions. Run `pnpm bench results-and-branches` for the related development Profiler cases.

| Operation                                                    | next.33 | next.34 |
| ------------------------------------------------------------ | ------: | ------: |
| TagPicker, first 1,000 options                               |  129.70 |   30.00 |
| TagPicker, replace all 1,000 options with new keys           |  486.00 |   43.40 |
| TagPicker, add one tag repeatedly with 1,000 options         |   19.49 |   16.73 |
| TagPicker, remove that tag                                   |   17.05 |   16.43 |
| TreeGrid, open one branch in 500 rows of eight cells         |   54.64 |    5.03 |
| TreeGrid, close one branch                                   |   52.05 |    4.18 |
| TreeGrid, move one cell right in 500 rows of twelve cells    |    5.31 |    2.50 |
| ToggleButtonGroup, change selection with 500 rebuilt buttons |    5.52 |    0.90 |
| RadioGroup, change selection with 500 rebuilt radios         |    6.56 |    1.54 |
| CheckboxGroup, change selection with 500 rebuilt boxes       |    7.02 |    1.38 |

TagPicker registers labels in a map used by actions, preserving announcements after options disappear. Repeated add and remove timings varied across runs. Replacing entire result sets saves the most time because each new label previously copied all earlier entries.

TreeGrid reuses unchanged row metadata and finds registered cells in the current row. The branch tests use keyboard input on alternating parent and child rows, with one child per parent. A parent supplying a new controlled open list still changes the selection context.

A controlled group passes just the member’s selected state and shared control settings into a memoized control. This costs more on some initial renders. Before forced layout, mounting 500 toggles took 5.6 ms and 7.5 ms respectively in the rebuilt case, and radios took 10.8 ms and 14.3 ms. Changing the selection still updates the DOM before child layout effects.

## next.35 compared with next.34

Production builds of the packed libraries ran in headless Chromium 160.0.8195.7 on a shared machine. These are medians in milliseconds after one warm-up pair, alternating the order of the two pages. GridList, Feed and reviews used seven pairs. Charts and docs used five. Timings include layout and exclude paint and user pauses. Run `pnpm bench preview-and-chart` for the related development benchmarks.

| Operation                                                      | next.34 | next.35 |
| -------------------------------------------------------------- | ------: | ------: |
| Mount a two-column board with 1,000 rows and move buttons      |   240.4 |   143.0 |
| Drag across columns on that board, including the final reorder | 1,417.5 |   104.1 |
| Update one preview on that board                               |   90.55 |    2.27 |
| Apply the drop on that board                                   |   219.9 |    56.9 |
| Drag across columns on a 500-row board                         |   416.4 |    33.1 |
| Same move with a custom move restriction                       |   551.1 |    50.1 |
| Complete a keyboard move in a 500-row board                    |   418.1 |    33.5 |
| Mount a standalone 1,000-row list with drag handles            |    46.5 |    56.8 |
| Update one drag preview in that list                           |   15.02 |    0.67 |
| Select an image annotation among 500                           |    3.04 |    0.53 |
| Select a text comment among 500                                |    1.10 |    0.45 |
| Select a video marker among 500                                |    1.89 |    0.88 |
| Append to 1,000 feed articles with a fixed total               |    5.63 |    5.01 |
| Append with an inferred total                                  |    5.37 |    6.94 |

A full move sums the start, twelve preview changes and the accepted drop, including the consumer rendering the new order. The preview figure averages the last ten changes in each sample. Both versions agreed on order, focus, tab stops and live announcements. Only rows whose drag state changes need to render a preview. Default move buttons can check the available destinations without building every possible next board. Custom restrictions still receive the proposed board.

The per-item subscriptions cost time on some mounts. Mounting the 500 image annotations took 23.2 and 27.0 ms. Feed articles now track their own position, including after keyed reorders. A known total lets earlier articles skip an append. With an inferred total, every article still needs a new `aria-setsize`.

Across 17 chart types with 150 values, stable plot and table children, and a new array containing the same immutable entries in order, the median speedup was 32×. All 17 exceeded 10× on that operation. With one entry edited the median was 1.18×, and with records recreated it was 1.41×. BarChart went from 0.67 to 0.03 ms for a copy and 1.30 to 1.27 ms for an edit. Each sample checked the rendered SVG and table markup, including that edits changed the output.

In an earlier ModelReview audit, rebuilding the scene for an unrelated parent update cost about 13 ms without the React Compiler. The example now keeps the scene stable while the view is unchanged. In the paired release run an update took 19.18 and 1.06 ms without the compiler. With the compiler both were under 0.06 ms. The compiled diagnostics editor example went from 0.78 to 0.015 ms on a parent update, while the uncompiled example went from 0.79 to 0.91 ms.

## next.36 compared with next.35

The packaged libraries ran in separate production pages in headless Chromium 160.0.8195.7. Each case warmed both pages, alternated their order and used the median of the listed pairs on a shared machine. Times in milliseconds include layout and exclude paint and user pauses.

| Operation                                                 | Pairs | next.35 | next.36 |
| --------------------------------------------------------- | ----: | ------: | ------: |
| Append to 1,000 articles, fixed total                     |    11 |    3.83 |    0.84 |
| Append to 1,000 articles, inferred total                  |    11 |    6.70 |    1.02 |
| Append to 4,000 articles, fixed total                     |     7 |   41.43 |    3.11 |
| Append to 4,000 articles, inferred total                  |     7 |   51.98 |    4.05 |
| Shuffle 1,500 articles                                    |     9 |    29.8 |    11.6 |
| Mount a standalone GridList with 1,000 drag handles       |    25 |    38.8 |    33.9 |
| Mount a two-column board with 1,000 rows                  |     9 |    82.4 |    66.7 |
| Drag across that board and apply the new order            |     9 |    65.4 |    54.9 |
| Apply the drop alone                                      |     9 |    35.2 |    32.0 |
| Complete a keyboard move in a 500-row board               |     9 |    24.2 |    20.3 |
| Apply a drop with a custom restriction in a 500-row board |     9 |    21.3 |    12.3 |

The collection checks document order going forward. Sorting adjacent rows in the opposite direction can make Chromium walk all preceding siblings for every comparison. Shuffled siblings use a bounded forward walk, with the general sort available for nested, sparse or shared elements.

Feed samples append twelve articles with stable earlier children, averaging the last ten updates. The fixed total includes the twelve new articles. With an inferred total, every existing article needs a new `aria-setsize`. In `pnpm bench list-and-feed`, updating 1,000 native articles took two commits and 59.6 ms in development. Updating just the changed accessible attributes during registration and order synchronization took one commit and 1.4 ms. This is the measured exception for native FeedArticle metadata. Explicit values remain consumer-owned. Custom components and Fragment receive computed values through React.

Standalone mount measurements check one tab stop and all handles before any input. A separate 25-pair comparison with next.34 took 37.4 and 31.2 ms respectively. The board uses column keys as accessible names. Stable registration callbacks keep label changes separate from row registration. An immediately accepted move skips a transient disabled state on every move button. The full drag includes the start, twelve previews and the accepted reorder. Small individual steps varied in both directions. Starting a 500-row drag rose from 0.7 to 1.0 ms.

In the diagnostics editor example, an unrelated parent update with the consumer compiler disabled took 0.465 and 0.010 ms across seven pairs. With compilation enabled both medians were at most 0.015 ms. These measurements exclude typing and syntax changes.

## 0.1.0-next.37

Run `pnpm bench keyboard-and-results selection-and-quotes` to compare these interactions. The table shows median wall time in milliseconds over five samples after warm-up, with 500 items in development Chromium on a shared machine.

| Operation                                                        | next.36 | next.37 |
| ---------------------------------------------------------------- | ------: | ------: |
| Mount TextReview after changing one side of every repeated quote |    41.1 |     2.7 |
| Mount TextReview after adding a header alone                     |     3.0 |     3.3 |
| Move through ten Toolbar controls                                |    25.3 |     1.2 |
| Jump past a Feed with Ctrl+End                                   |     0.8 |     0.4 |
| Reverse individually wrapped Feed articles                       |     4.6 |     4.3 |
| Replace one of 499 selected tags in TagPicker                    |     5.4 |     3.0 |
| Try a GridList move when all destinations are blocked            |     6.6 |     0.8 |

TextReview indexes both sides of repeated quotes independently, preserving ties. Toolbar and SplitButton reuse the list of eligible controls until the DOM changes. Feed walks outward from its boundary, and collection ordering can walk sibling wrappers when each contains one registered item. TagPicker shares its duplicate check with the options. GridList uses the slot supplied by keyboard navigation and still supplies a separate proposed order for every restriction callback.

The workload matters. Already matching quotes need little work, and reversing rows takes fewer comparisons than a random shuffle. A move accepted on the first attempt avoids the repeated searches that dominate the blocked case. Small changes near the timer resolution are inconclusive.

## 0.1.0-next.38

### Selection, navigation and mixed layouts

These production measurements compare packed next.37 with the working tree. Each cell gives the median milliseconds before and after the change over 7–11 alternating pairs after warm-up. Timing includes browser layout on a shared machine. The development benchmarks in `pnpm bench keyboard-and-results selection-and-quotes` exercise the same paths with smaller lists and report React commits separately.

| Operation                                                                         |  Chromium 160 |   Firefox 162 |
| --------------------------------------------------------------------------------- | ------------: | ------------: |
| Switch the active annotation among 300 highlights                                 |   0.22 → 0.07 |    198 → 1.67 |
| Shift 1,000 repeated quotes and change context for every tenth quote              |   10.6 → 10.4 |      139 → 14 |
| Swap two Inventory cards among 5,001 entries including one wide card, 101 mounted |  45.75 → 4.88 |  258.5 → 5.25 |
| Swap two cards with all 2,001 small cards mounted                                 | 15.45 → 12.45 | 22.75 → 18.75 |
| Move focus one card in a 1,500-card Inventory                                     |   2.78 → 0.75 |   5.08 → 3.69 |
| Pass a fresh array of the same ten selected tags to 1,500 options                 |  11.16 → 0.80 |    64.2 → 4.4 |
| Replace one of those ten tags                                                     |   12.14 → 2.4 |    40.4 → 6.8 |
| Move one result in a 2,000-option Autocomplete                                    |   1.19 → 0.61 |   2.38 → 1.31 |

TextReview moves only the old and new selected ranges between shared highlights. It fills a new highlight before registering it, which saves repeated painting work in Firefox. Inventory tracks small rectangles by cell even when large entries require overlap checks. Navigation compares neighbors in one pass, and unrelated keys skip the search entirely. A non-navigation key inside a card input took less than a millisecond in both versions.

TagPicker shares selection membership with its options while keeping the consumer's order for form submission. Autocomplete checks visibility as navigation reaches each candidate, so a nearby result does not require checking every option's ancestors. List sizes, mounted content, browser, and host load all affected the results. Differences below a millisecond are especially sensitive to timer resolution.

### Follow-up measurements

The next comparison starts from the local build above. Each browser cell shows median milliseconds before and after the follow-up changes across eleven alternating pairs with packed builds. Run `pnpm bench keyboard-and-results selection-and-quotes` for the smaller development cases.

| Operation                                            |  Chromium 160 |   Firefox 160 |   WebKit 27.2 |
| ---------------------------------------------------- | ------------: | ------------: | ------------: |
| Type with 1,500 stable results supplied by the app   |  13.18 → 1.27 |  35.17 → 4.00 |  13.83 → 1.17 |
| Type with a local filter retaining all 1,500 results | 12.88 → 15.12 | 35.00 → 35.17 | 14.67 → 13.33 |
| Click near the first of 600 TextReview highlights    |   3.18 → 2.10 |   1.33 → 0.50 | 23.17 → 22.33 |

Autocomplete options subscribe to the query only when a local filter needs it. The local-filter control slowed down in Chromium. A further 21 pairs with the browser pages created in reverse order measured 12.85 → 13.32 ms. TextReview uses the browser's highlight hits to narrow geometry checks, retaining active annotation priority, then reverse annotation order. Shadow trees and unavailable hit results still use rectangle checks.

Two isolated calculations ran in Node 24.12. Inventory skips placements that still intersect the blocking card. A resize covering a 100 × 100 grid and displacing 100 cards took 102.64 → 0.44 ms over eleven pairs. GenUI checks independent built-in leaf updates individually even around an append, validating the entire tree at structural changes and before committing. A batch of 100 updates and one append to 800 progress bars took 195.69 → 13.70 ms across nine pairs. One update and one append to 30 bars took 0.83 → 0.98 ms. These timings exclude React rendering.

## 0.1.0-next.39

These median milliseconds compare the packed next.38 and next.39 builds in a production app. Seven pairs ran in alternating order after warm-up on a shared machine. Each browser measurement includes layout and excludes final painting.

| Operation                                                             | Chromium 160 | Firefox 160 | WebKit 27.2 |
| --------------------------------------------------------------------- | -----------: | ----------: | ----------: |
| Resize across 2,000 Inventory cards, 100 mounted                      |  121.4 → 5.9 |  323 → 12.3 |  76.3 → 9.3 |
| Same resize, all 2,000 mounted                                        | 216.5 → 90.4 | 436 → 123.3 | 199.3 → 131 |
| Resize across 400 cards, all mounted                                  |     12 → 9.1 | 28.7 → 20.7 |   32 → 29.7 |
| Move 1,200 repeated quotes with 16 characters of context on each side | 499.3 → 22.2 |    215 → 23 |   324 → 312 |
| Mount a second review with 180 highlights                             |    0.9 → 1.1 |       2 → 3 |       1 → 1 |
| Remove that review while keeping the first selection                  |    0.4 → 0.4 |      98 → 1 |     30 → 31 |

Inventory grows a full-width heading into occupied rows on a 100-column grid. When displaced cards have the same dimensions, each search can resume at the previous placement because occupied cells only accumulate. Rendering every card still takes substantial time.

TextReview inserts a header and changes the context of every tenth quote. Imported anchors with short, equal-length sides now share a lookup per quote and context length. Removing a large group of shared highlights can avoid Firefox repainting each deletion when no unrelated highlight competes for paint order. The Firefox cleanup time is near the timer resolution. The second review mounted slightly slower in Chromium and Firefox, and WebKit showed little change on either TextReview workload.

In Node 24.12, validating one new GenUI edit after 100 separate updates to 800 progress bars fell from 283 to 14.7 ms over nine alternating pairs. Each historical update to an independent built-in leaf reuses the target indexes and validates the changed props. Structural turns refresh the indexes. The current edit still receives full validation. These times exclude rendering.

## After next.39

GenUI replays a historical batch of independent built-in leaf updates by validating each intermediate value and staging the result per target. Repeated updates build on the last staged value. Only a fully valid batch changes the document or its revisions. Appends, state contracts, custom vocabularies and the current turn keep full validation.

In Node 24.12, validating one new edit after 100 replies to an 800-item view took 228.7 → 14.4 ms with two updates per reply and 255.2 → 18.3 ms with five. These are medians across nine alternating pairs against next.39, excluding rendering. With one update per reply, 31 pairs measured 14.77 → 15.00 ms.

Autocomplete checks the local filter in the ListBoxOption wrapper when the label is a plain string with stable whitespace or has an explicit textValue. The compiler can reuse the inner part when the match stays the same. Options that need their rendered text still read it after commit.

Each cell shows median milliseconds per input with 1,500 options, comparing packed next.39 with the integrated code. Seven pairs ran in alternating order after warm-up on a shared machine. Times include a layout read and exclude final paint.

| Options                                              |  Chromium 160 |   Firefox 160 |   WebKit 27.2 |
| ---------------------------------------------------- | ------------: | ------------: | ------------: |
| Plain labels, all stay visible                       |  19.60 → 4.68 |  33.33 → 6.67 |  15.00 → 2.33 |
| Plain labels, switch between 1,000 and 1,500 results |  20.22 → 8.23 | 37.00 → 18.17 |  15.50 → 7.00 |
| Nested elements with textValue                       |  19.17 → 3.30 |  30.17 → 5.33 |  14.67 → 2.00 |
| Nested elements without textValue                    | 18.10 → 13.78 | 31.83 → 25.50 | 14.50 → 12.83 |
| Stable results supplied by the app                   |   1.00 → 0.85 |   2.67 → 3.33 |   0.83 → 0.67 |

Firefox was slower with 1,500 app-supplied results. A further 21 pairs with reversed page creation order measured 2.33 → 2.83 ms. With 50 app-supplied results both builds measured 0.67 ms in Firefox.

### Component audit after the first GenUI and Autocomplete changes

The starting build included the two changes above on top of next.39. Across all 147 production examples, the median time to import an example, render it and read layout in Chromium 160 went from 17.65 to 17.15 ms. The median estimated compressed JavaScript size rose from 90,863 to 91,450 bytes. Each example ran in six alternating pairs of fresh documents on localhost with React already loaded. These measurements exclude page bootstrap, styling and paint. All 147 server HTML comparisons matched.

The table gives median milliseconds per operation in nine alternating pairs after warm-up. Browser interactions include synchronous layout. The GenUI rows measure validation in Node 24.12 without rendering. Replaying a historical append can validate just the new subtree when the container accepts arbitrary nodes and the existing identity, depth and size constraints still hold.

| Workload                                                  | Before | After |
| --------------------------------------------------------- | -----: | ----: |
| GenUI edit after 850 appends to 100 progress bars         | 877.60 | 10.17 |
| GenUI edit after 850 updates to 400 text items            | 562.73 |  9.44 |
| Connect, select an output among 400 controlled port pairs |   4.35 |  0.88 |
| Tree, move one row among 1,500                            |   0.84 |  0.33 |
| Sankey, move one node among 1,200                         |   1.78 |  0.65 |
| Heatmap, mount 1,200 cells with a table                   |  39.90 | 25.30 |
| Heatmap, rerender with a new title                        |   7.30 | 10.60 |
| ListBox, type to select the next option among 3,000       |   2.00 |  2.30 |

Two slowdowns repeated with browser page creation order reversed. The synchronous Heatmap title update took 7.2 → 9.3 ms across 17 pairs. Selecting the next ListBox match took 1.9 → 2.3 ms across 21 pairs. The isolated typeahead helper avoids copying the list on an early match, but focus, selection and layout still dominate the keypress.

## After next.40

This round measured mounting, a parent update and the main interactions of 60 more cases, covering families without a benchmark. Production builds of `main` at next.40 and the changed code ran in separate pages in headless Chromium with React 19.3.1, alternating their order on a shared four-core machine. Times are median milliseconds, include layout and exclude paint. `pnpm bench updates-and-panels` runs smaller development versions.

| Operation                                        | Pairs | Before | After |
| ------------------------------------------------ | ----: | -----: | ----: |
| Mount 100 floating panels, all open              |     7 | 498.10 | 25.80 |
| Mount 10 floating panels, all open               |     7 |   7.90 |  3.40 |
| Open another item among 200 navigation items     |    15 |   2.50 |  0.75 |
| Add a toast to a queue of over 100               |    15 |   1.08 |  0.65 |
| Dismiss a toast from that queue                  |    15 |   0.95 |  0.57 |
| Update the parent of four calendars              |    15 |   0.90 |  0.60 |
| Pick a date in one of them                       |    15 |   0.52 |  0.40 |
| Mount a comparison of 400 features and 3 options |    21 |  19.30 | 16.60 |

- **Panels opened together focus once.** Each focus call made the browser lay out every panel again. The group now runs one request after the commit, so only the front panel takes focus. Panel order lives in a store that each surface reads for its own place.
- **A toast update renders that toast.** The queue has its own context, so components that only call `useToast` no longer render when it changes.
- **Navigation items subscribe to their own open state.** Mounting 200 items took 8.9 and 9.0 ms in this run, and 7.0 and 7.9 ms in an earlier one.
- **Calendar days are memoized.** Picking a date or previewing a range renders only the days whose state changes. In production one month was already near the timer resolution, so the saving shows mostly in the development render counts.
- **Comparison reads its options and rows from their refs.** It mounts in two commits instead of three.

`update-scope.composition.test.tsx` holds the render counts and the single focus call.

A profile of all the other cases found React and the browser taking nearly all the time. No library function took more than 1% of it. Per-marker selection in Map, and registering Citations, PinInput and Connect cards from their refs, were tried and removed because repeated production runs showed no reliable gain.
