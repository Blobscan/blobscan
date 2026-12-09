# Spec: rankings

## Terms

**Ranking**, **Ranked entity**, **Rank movement**, **Blob space share**, **Rolling window**, **Blob fee**, **Execution base fee**, **Priority fee**, **Total fee** and **Execution fee data** have the meanings in `GLOSSARY.md`.

- **Efficiency**: blob usage size divided by blob size, as a percentage.
- **Other**: the activity of senders that have no rollup label (the `OTHER` category).

## Goals

- Show who uses blob space now, in a short rolling window.
- Rank rollups and sender addresses by blob count, blob transaction count, fees and usage size.
- Use the current metrics tables. Add no ranking table.

## Rankings

| Ranked entity  | Metric                 | Secondary value               |
| -------------- | ---------------------- | ----------------------------- |
| Rollup         | Blob count             | Blob space share              |
| Rollup         | Blob transaction count | Share of the total            |
| Rollup         | Fees                   | USD value, share of the total |
| Rollup         | Blob usage size        | Efficiency                    |
| Sender address | Blob count             | Blob space share              |
| Sender address | Blob transaction count | Share of the total            |
| Sender address | Fees                   | USD value, share of the total |
| Sender address | Blob usage size        | Efficiency                    |

- Blob space share is not a separate ranking. Each blob uses the same blob gas, so the order by blob gas is the order by blob count.
- The fee rankings sort by the total fee, in wei. USD is a secondary value.
- An entity with no total fee has no rank in a fee ranking, and is at the end of it. See "Total fee".
- The denominator of each share is the network total of the window, with **Other** included.
- A fee share has an exception. When the network total fee is not available, the denominator is the sum of the total fees of the entities that have a total fee. In a rollup ranking, these entities are the rollups and **Other**. In a sender address ranking, they are all the sender addresses, also when the `category` input is set. The denominator thus always includes each ranked entity that has a total fee, and a share is not more than 1. The response then has `isSharePartial: true`. An entity with no total fee has no share. When no entity has a total fee, no entity has a share. See ADR 0005.
- A sender address ranking includes all senders by default. The `category` input gives only the senders with a rollup label (`rollup`) or only the senders with no rollup label (`other`). The ranks are positions among the returned senders. A sender with a rollup label shows a rollup badge.
- The Rankings page shows the rollups, and the senders with no rollup label (the category "Other"). It does not show the senders with a rollup label one by one: their activity is in the rollup rankings.
- **Other** is not a row in a rollup ranking.
- A self-send counts for its sender one time, through the `sent_*` columns.

## Rolling windows

| Window             | Source rows | Periods                                                            | Sparkline points |
| ------------------ | ----------- | ------------------------------------------------------------------ | ---------------- |
| 24 hours (default) | Hourly      | The 24 closed hours before the current hour, and the current hour  | 25               |
| 7 days             | Daily       | The 7 closed UTC days before the current day, and the current day  | 8                |
| 30 days            | Daily       | The 30 closed UTC days before the current day, and the current day | 31               |

- This is the rule of the address metrics: the closed periods of the time frame, and the current period, which is partial.
- The previous window is the same number of closed periods immediately before the current window.
- The 24-hour window with its previous window reads 49 hourly rows. This is inside the 30-day retention of `address_hourly_metrics`.

## Aggregation

### Rollups

- Read the `hourly_metrics` or `daily_metrics` rows that have a rollup, in the window.
- Sum each metric for each rollup.
- Read the totals from the global row (category and rollup are null).
- Read **Other** from the row of the `OTHER` category.

### Sender addresses

- Read the `address_hourly_metrics` or `address_daily_metrics` rows in the window, through the `period_start` index.
- Sum the `sent_*` columns for each address. Ignore an address whose sum of `sent_total_transactions` is zero.
- Join `address` to get the rollup label.
- Run the query at request time. Production has about 238 active addresses each day, so the 30-day window with its previous window reads about 14,000 rows.

### Derived values

| Value         | Calculation                                                                                                |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| Blob size     | `total_blobs × 131072`                                                                                     |
| Blob gas used | `total_blobs × 131072`                                                                                     |
| Efficiency    | `total_blob_usage_size ÷ blob size`                                                                        |
| Share         | value of the entity ÷ network total of the window                                                          |
| Total fee     | `total_blob_base_fee + total_execution_base_fee + total_priority_fee`. NULL when an execution fee is NULL. |

### Rank movement

- Give each entity a position in the current window and in the previous window, by the same metric, with `ROW_NUMBER()`.
- Order equal values by the entity identifier, so that the ranks and the pages are stable.
- An entity with no value for the metric has no rank.
- Join the two results on the entity.
- Rank movement = previous rank − current rank.
- An entity that sent no blob transactions in the previous window is new. An address that only received transactions in the previous window is thus new.
- Calculate the previous rank on all entities, not only on the returned page.

## API

### `rankings.get({ entity, category, metric, timeFrame, p, ps })`

| Input       | Values                                       | Default  |
| ----------- | -------------------------------------------- | -------- |
| `entity`    | `rollup`, `address`                          | Required |
| `category`  | `rollup`, `other` (only for `address`)       | Not set  |
| `metric`    | `blobs`, `transactions`, `fees`, `usageSize` | Required |
| `timeFrame` | `1d`, `7d`, `30d`                            | `1d`     |
| `p`         | Page number, from 1                          | 1        |
| `ps`        | Page size, 1 to 50                           | 10       |

The response has:

- `window`: the granularity, the start of the current window and of the previous window, and the start of each period.
- `totals`: the network totals of the window for all metrics.
- `other`: the totals of **Other**.
- `totalItems`: the number of ranked entities in the window.
- `items`: one object for each row.

Each item has:

- `rank` and `previousRank`. Each one is null when the entity has no value for the metric.
- `isNew`: true when the entity sent no blob transactions in the previous window.
- `entity`: the ranked entity. Its `type` is `rollup` or `address`. A rollup has `rollup`. A sender address has `address`, and its rollup label in `rollup` (null when it has none).
- `metrics`: blobs, transactions, the blob fee, the execution base fee, the priority fee, the total fee, the blob fee and the total fee in USD, the usage size and the blob size.
- `share`: the share for the selected metric, from 0 to 1.

The response also has `isSharePartial`: true when the network total of the metric is not available. Only the fee metric can have no network total.

- `series`: the values of the selected metric for each period of the window. A period with no row is zero. A period with no execution fee data is null in a fee series.

Rules:

- Reject a request that has `category` with `entity: rollup`.
- The order is from the largest value. An entity with no rank is always at the end.
- Use offset pagination (ADR 0004).
- Expose the procedure in the REST API as `GET /rankings/{entity}`.
- Cache each response for 10 minutes, keyed by the input. The live aggregates refresh at the same interval.

## Web

### Navigation

- Add an "Analytics" menu to the top bar, with the entries Stats and Rankings.
- Remove the Stats link from the top level.
- `/stats` does not change.

### `/rankings`

- A card bar with two selectors. A change applies immediately.
  - The window selector. Its value is in the URL (`?timeFrame=7d`).
  - The category selector, with the categories of the app: Rollup (default) and Other. Its value is in the URL (`?category=other`).
  - At the other end of the bar, the dates of the window in UTC, from `window` of the API response. For example "Dec 1 – Dec 8, 2026 UTC". A window of 24 hours also shows only the dates.
  - The dates have a tooltip that tells that the current period is in progress and that its values are partial.
- Below the title, one sentence that describes the page. Each card title has a help icon with a description of its metric.
- No cards with the network totals. The Stats page shows the totals.
- The page requests only the rankings of the selected category.
- Each category shows four ranking cards and, below them, a treemap of blob space share.
- A rollup shows the full rollup badge when its column has space for it. If not, it shows the compact badge and a name that can be cut.
- The Rollup category shows the rollups. In the treemap, each tile has the rollup colour, and **Other** is a grey tile with the tooltip "Senders with no rollup label". A "More rollups" tile shows the rollups after the first 50.
- The Other category shows the sender addresses with no rollup label (`entity: address`, `category: other`). In the treemap, each tile is a sender, and a "More senders" tile shows the senders after the first 50. The rollups have no tile, so that the senders are easy to compare. The share of a tile is a part of the network total.
- Each card calls `rankings.get` one time and shows the top 10.
- Each row shows: rank, entity, a sparkline of `series`, value, share and rank movement.
- Each bar is below the value that it refers to. Below the share, a bar shows the share. A full bar is the network total. The bars of all the rows have the same length and are in one column. All the bars of a ranking are the same component (`MetricDistribution` with no legend), so they look the same. The tooltip of the share bar gives the share and tells what the total is. Each column has the same width in all the cards, and all the rows have the same height, so the columns and the bars of the cards are in line. In the fee ranking, the two bars of a row are on one line, at the bottom of the row. In the other rankings, the share bar is immediately below the share. The trend column is wide, and it has more space on its right side, so that the sparkline is clearly apart from the value.
- Each card shows its rows with the `Table` component of the app, with fixed column widths. This keeps the ranking cards consistent with the other tables. The table has a minimum width, so that the entity column always has space. When the card is narrower than this width, the card scrolls horizontally. When the page has two columns of cards and the screen is narrower than 1280 px, the card has no sparkline and no "Trend" header.
- The link to the page in the navigation has the default category (`/rankings?category=rollup`).
- Each card has a header for each column: "#", "Rollup" or "Address", "Trend", the name of the value, "Share" and "Change".
- A sender address shows as many characters as its column permits, with a minimum of 4 characters on each side of the ellipsis. If the copy button does not fit with this minimum, the row does not show it. On a narrow screen, the card has no sparkline and no "Trend" header.
- The usage size cards show efficiency as a secondary value.
- A card has no link to a full list. The page shows only the top 10 for now.

### Full ranking pages (not built)

The web app has no page with the full ranking for now. The API has the pagination that such a page needs. It has no `sort` input: add it when a client needs it.

### New components

- A treemap chart (echarts `treemap`). The codebase has line, bar and heatmap charts only.
- A sparkline.
- A ranked row and a ranking card. `PercentageBar`, `DistributionBar` and `MetricCard` exist.

## Total fee

The fee rankings use the total fee: the blob fee, the execution base fee and the priority fee together.

### Columns

The network metrics tables already have `total_execution_base_fee`, `total_priority_fee` and their USD columns.

The six `address_*_metrics` tables get the same four columns with the prefix `sent_` and with the prefix `received_`. `docs/specs/address-metrics.md` has the rules.

### Rules

- The execution fee columns follow ADR 0002. A row has NULL in them when one or more of its transactions have no execution fee data. No table has a count of the transactions with complete data.
- The sum of a window is NULL when one or more of its rows are NULL. The total fee of that entity is then not known.
- An entity with no total fee has no rank in a fee ranking. It is after all the entities that have a total fee, in the order of the entity identifier. Its row shows the blob fee and the text "Total fee not available".
- The query does not use the blob fee as the value of such an entity. That would mix two different values in one order.
- Each fee row shows, below the total fee, a split bar of the execution base fee, the priority fee and the blob fee, with the colors of the fee card of the Stats page. A full bar is the total fee of the entity. The tooltip of a segment gives the amount of the fee part and its percentage of the total fee. A row with no total fee has an empty bar.
- Before the release, run the transaction backfill, and then backfill all the address metrics partitions. Until then, the sender fee rankings have no ranks for the periods that Dagster did not aggregate again.

## Tests

- API: the ranking order, ties, shares that include **Other**, rank movement (up, down, no change, new), the window boundaries for each time frame, pagination, and an empty window.
- Web: the ranking card, the ranked row, the treemap with **Other**, and the window selector in the URL.
- Follow the test conventions of the repository: behavioural names, one test file for each component, no test files for helpers.

## Out of scope

- Receiver rankings.
- Rankings of block builders, proposers or fee recipients. Blobscan does not store them.
- Rankings of single blobs or transactions, and reused blobs.
- All-time and calendar windows.
- A bump chart of rank through time, and a scatter chart of blobs against fees.
- A precomputed ranking table. Add one only if the request-time query becomes slow.
- A separate efficiency ranking.
- The execution fees in the `address.*` procedures and on the address page.

## Delivery

- Start from `origin/main`. Changesets are `minor`.
- One pull request has the address execution fee columns, the Dagster changes, `rankings.get`, the navigation menu and the Rankings page.
- After the deployment, backfill the address metrics partitions in Dagster.
