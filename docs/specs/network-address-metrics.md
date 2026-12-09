# Spec: network address metrics

## Context

The stats page has one address metric now: `total_unique_senders` and `total_unique_receivers`. These columns count **new** addresses only, and many users read them as **active** addresses. They also have two errors:

- They use `address.first_block_number_as_*`, which can point to a forked block.
- `total_unique_receivers` counts a self-sender as a receiver.

The address metrics of `docs/specs/address-metrics.md` added one row for each address and period (`address_{hourly,daily,weekly,monthly,yearly,all_time}_metrics`). A count of these rows is an exact distinct count of addresses at each level. This spec uses those tables to add network-wide address metrics to the network metrics tables.

The decision to calculate the network metrics from the address metrics is in `docs/adr/0003-network-metrics-read-address-metrics.md`.

## Terms

The terms are in the Addresses section of `GLOSSARY.md`: sender, receiver, self-send, self-sender, active sender, active receiver, active address, first seen, new address, new sender, new receiver, active days, returning, churned, net growth, address flow and total. All of them count canonical transactions only.

A summary of the rules that the SQL must follow:

- An address is active in a period with at least one transaction. There is no larger threshold.
- An active receiver has at least one received transaction that is not a self-send (`received_total_transactions > self_total_transactions`). Thus a self-sender is not an active receiver.
- An active address counts one time, also when it is an active sender and an active receiver.
- An address is new one time as an address, one time as a sender and one time as a receiver. These can be in different periods.

## Goals

- Show active, new, returning, churned and total senders, receivers and addresses on the stats page, for each granularity.
- Show active senders and new addresses for each category and rollup.
- Show the unique active addresses and the average active days for any time frame.
- Correct `total_unique_senders` and `total_unique_receivers`, and keep their names.

## Metrics

### Columns in the network metrics tables

Add these columns to `hourly_metrics`, `daily_metrics`, `weekly_metrics`, `monthly_metrics`, `yearly_metrics` and `all_time_metrics`. All are `INT`.

| Metric | Senders | Receivers | Addresses |
|---|---|---|---|
| Active | `total_active_senders` | `total_active_receivers` | `total_active_addresses` |
| New | `total_unique_senders` (existing) | `total_unique_receivers` (existing) | `total_new_addresses` |
| Churned | `total_churned_senders` | `total_churned_receivers` | `total_churned_addresses` |
| Total | `total_senders` | `total_receivers` | `total_addresses` |

One more column: `total_active_rollups`, the number of rollups with at least one active sender.

- That is 11 new columns. The two `total_unique_*` columns are calculated again with the new definition.
- Returning is `active − new` for each role. It is not stored.

### Calculation

For a period P at a level, with the address table of the same level (`address_{level}_metrics`):

| Metric | Calculation |
|---|---|
| Active senders | `COUNT(*) FILTER (WHERE sent_total_transactions > 0)` of the rows of P |
| Active receivers | `COUNT(*) FILTER (WHERE received_total_transactions > self_total_transactions)` of the rows of P |
| Active addresses | `COUNT(*)` of the rows of P that are an active sender or an active receiver |
| New (each role) | The active rows of P whose address has no active row of the same role in an earlier period |
| Churned (each role) | The active rows of P−1 whose address has no active row of the same role in P |
| Total (each role) | The distinct addresses with an active row of the same role before the end of P |
| Active rollups | `COUNT(DISTINCT address.rollup)` over the active senders of P, without NULL |

- A period can have a global network row and no address row, for example an hour without blob transactions. Its active and new values are 0, its total values are the totals of the period before it, and all the active addresses of P−1 are churned. The values are not NULL.
- The address tables get two generated columns, `is_sender` and `is_receiver`, with the rules of active sender and active receiver. Dagster and the API read these columns, so the rules are in one place.
- "Earlier period" and "before the end of P" read `address_all_time_metrics`, which has one row for each address. Its `sent_first_block_timestamp` and its new `received_first_non_self_block_timestamp` give the time at which an address became a sender and a receiver. These times are global, so they are correct for any P. The unique key on `address` makes the lookup of each address of P an index lookup, and the totals are a count of one row for each address, not of one row for each address and day.
- `received_first_block_timestamp` cannot serve, because it counts a self-send. Add `received_first_non_self_block_timestamp` (`TIMESTAMP(3)`, NULL when the address received only self-sends) to the six address tables. The address SQL calculates it from the transactions, and the rollup and all-time SQL take its `MIN`.
- The all-time rows cover the days until `aggregated_until`. The SQL also reads the address rows that are not in them yet: the daily rows after `aggregated_until` and before the day of P. Without all-time rows, this is the full daily history.
- At the hour level, they also read `address_hourly_metrics` for the hours of the day before and the earlier hours of the same day. Thus an hour does not wait for the `address_daily_metrics` row of the day before, which the automation updates some time after that day ends.
- `total_*` counts the all-time rows (one for each address), plus the few daily rows after `aggregated_until`. A full read of the daily table (160k rows now, about 1 s, see `docs/specs/address-metrics.md`) would occur in each run of each level, and its cost would grow each day.

### Churned

- Churned is calculated at the day level and above only. It is NULL at the hour level.
- Churned is NULL for the current period. Until the period ends, an address that is not active yet would count as churned. The run after the period closes writes the value.

### Dimensions

The network metrics put a transaction in the category and the rollup of its sender. The address tables do not have the counterparty of a row, so receivers cannot get a rollup.

| Row | Address columns |
|---|---|
| Global (`category = NULL`, `rollup = NULL`) | All |
| Category and rollup | `total_active_senders`, `total_unique_senders` and `total_new_addresses`. The others are NULL. |

- `total_new_addresses` of a category or rollup row counts only the new addresses that are active senders in P. The row of a sender always exists, but an address that only received in P can have no row of its category. Thus these values do not add up to the global row.

- The category and the rollup come from `address.rollup` of the sender: `rollup` when it is not NULL, else `other`. This is the same rule as `aggregate_tx_hourly.sql`.
- `total_new_addresses` in a rollup row counts the new addresses with that `address.rollup` that sent in P. A rollup address is almost always a sender, so this shows new batcher keys.
- `address.rollup` is the label at the time of the run, the same as the current network metrics.

### All-time row

`all_time_metrics` has the totals of all closed periods plus the current day:

- Active and total, for each role: the addresses of `address_all_time_metrics` with an active role, plus the addresses of the current day in `address_daily_metrics` that are not in it.
- New: the same as total. Churned: NULL.
- Active rollups: the rollups with at least one active sender since Dencun.

## Dagster

### Asset order

Each network level reads the address table of the same level, so it runs after it:

| Asset | New dependency |
|---|---|
| `hourly_metrics` | `address_hourly_metrics`, same partition. `hourly_metrics_job` selects both assets, so one run of the live or the catch-up schedule runs `address_hourly_metrics` and then `hourly_metrics`. |
| `daily_metrics` | `address_daily_metrics`, same partition |
| `weekly_metrics` | `address_weekly_metrics`, same partition and the previous partition |
| `monthly_metrics` | `address_monthly_metrics`, same partition and the previous partition |
| `yearly_metrics` | `address_yearly_metrics`, same partition and the previous partition |
| `all_time_metrics` | It also reads `address_all_time_metrics` and `address_daily_metrics`. Its schedule does not change. |

- Each network level also reads `address_all_time_metrics` for the earlier activity. It does not depend on it as an asset: the all-time asset runs only after a closed period changes, and the SQL reads the daily rows after `aggregated_until`.

- `daily_metrics` depends on the previous partition of `address_daily_metrics` too, for churned. Use `TimeWindowPartitionMapping(start_offset=-1)`.
- `address_hourly_metrics` does not depend on `hourly_metrics` anymore, and it has no automation condition: `hourly_metrics_job` runs it. `address_daily_metrics` keeps its dependency on `address_hourly_metrics`.
- The automation conditions of the other assets do not change. A re-run of an address partition also runs the network partition of the same level.

### SQL

- A new SQL file, `aggregate_address_activity.sql`, has the calculation for all levels, with a different source table and `DATE_TRUNC`. It runs as an `UPDATE` of the network rows of the window, after the current SQL of the level, in the same transaction.
- Remove the calculation of `total_unique_senders` and `total_unique_receivers` from `aggregate_tx_hourly.sql`. Remove their `SUM` from `aggregate.sql` and `aggregate_all_time.sql`.
- `aggregate_all_time.sql` gets a second `UPDATE` for the all-time address columns.

### Hours older than the retention

`hourly_metrics` keeps its rows forever, but `address_hourly_metrics` keeps 30 days only. `delete_window` deletes the hourly rows before the insert.

- For the hours of the window that are older than the retention, the asset copies the address columns of the current rows before `delete_window`, and writes them back after the insert, in the same transaction. Thus a catch-up or a backfill of an old hour keeps the values of the earlier runs.
- The hours from the first midnight inside the retention get the `UPDATE` from `aggregate_address_activity.sql`. The address activity of an hour reads the earlier hours of its day, so all the hours of that day must still be in `address_hourly_metrics`. The hours before that midnight (at most 23) keep the values of their earlier runs.

### Checks

- Remove `total_unique_senders` and `total_unique_receivers` from `ROLLUP_COLUMNS`. They are not sums anymore.
- Keep `total_unique_senders` in `DIMENSION_COLUMNS`, and add `total_active_senders`. The category rows of a sender are disjoint, so they add up to the global row. `total_new_addresses` is not in the list: its category rows count only the senders (see "Dimensions").
- Add a check on `daily_metrics`, `address_activity_is_consistent`. It has the `WARN` severity and runs on the cron of the other consistency checks. The jobs do not run the checks, so a blocking check would not stop a run. The check finds:
  - `total_active_addresses ≥ GREATEST(total_active_senders, total_active_receivers)`, and `≤` their sum
  - each new value `≤` the active value of the same role
  - each total value, for each role, is the total of the day before plus the new value of the day. Thus a total does not go down, and the sum of the new values up to a day equals the total of that day.

### Re-runs

- New, total and returning values of P depend on all the periods before P. A re-run of an old day does not run the later periods again. This occurs only after a reorg or a fix of the raw data. A backfill of the network assets corrects the later periods.
- Churned of P depends on P−1. The partition mapping runs P again after P−1 changes.

### Backfill

1. The address assets must have the full history: the daily, weekly, monthly, yearly and all-time backfills of `docs/specs/address-metrics.md`. This also fills `received_first_non_self_block_timestamp`.
2. Run a backfill of `daily_metrics` for the full history (`BackfillPolicy.multi_run(30)`). The eager automation then runs `weekly_metrics`, `monthly_metrics` and `yearly_metrics` again.
3. Run a backfill of `hourly_metrics` for the last 30 days. Older hours keep NULL in the new columns, and their `total_unique_*` keep the old values.
4. Run `all_time_metrics` one time.

The current columns are calculated again from the same sources, so their values do not change.

## API

### `stats.getTimeseries`

- Add the 11 new columns to `timeseriesMetricsSchema`: `totalActiveSenders`, `totalActiveReceivers`, `totalActiveAddresses`, `totalNewAddresses`, `totalChurnedSenders`, `totalChurnedReceivers`, `totalChurnedAddresses`, `totalSenders`, `totalReceivers`, `totalAddresses` and `totalActiveRollups`.
- No other change: the procedure reads the columns as all the other metrics.
- Fill the gaps with zeros, the same as the other metrics, except the total columns: a gap takes the value of the last period before it.
- Update the description of `totalUniqueSenders` and `totalUniqueReceivers` in the OpenAPI document: new senders and new receivers, canonical transactions only, and no self-senders as receivers.

### `stats.getOverall`

- Return the same new columns as `stats.getTimeseries`, with the same OpenAPI descriptions.

### `stats.getAddressActivity({ timeFrame })`

A new procedure. A sum of the periods of a time frame counts an address one time for each period, so the web cannot calculate these values from the timeseries.

Return, for each role (senders, receivers, addresses):

| Value | Calculation |
|---|---|
| `uniqueActive` | `COUNT(DISTINCT address)` of the active rows in the time frame |
| `new` | The addresses whose first active row of the role is in the time frame: the sum of the new values of the global network rows of the time frame. An address is new in one period only, so the sum is exact. |
| `avgActiveDays` | The active days ÷ `uniqueActive`. The active days are one for each active address and day of the time frame. |
| `minActiveDays`, `maxActiveDays` | The lowest and the highest number of active days of one active address in the time frame. NULL when no address is active, and for `All`. |

Plus `activeRollups`: the rollups with at least one active sender in the time frame.

- The periods are the hours of `1d` (`address_hourly_metrics` and `hourly_metrics`), and the days of the other time frames (`address_daily_metrics` and `daily_metrics`).
- `uniqueActive` is the only value that reads the address tables for each request. The network rows cannot give it: a sum of periods counts an address one time for each period. This read is an exception to the rejected option "Live queries in the API" of the ADR.
- `new` reads the global network rows.
- `activeRollups` reads the rollup rows of the network table: the rollups with `total_active_senders > 0` in a row of the time frame. Dagster writes these rows with `address.rollup`, so the address rows need no join to `address`. After a rollup change, the rows have the earlier rollup until `backfill_rollup_change` runs.
- The active days are the sum of the active values of the global `daily_metrics` rows of the time frame. Each value is the count of the active address daily rows of that day, so the query reads one row for each day. A day with NULL values (before the backfill) adds 0.
- For `1d`, the hours can be in two days, and the daily rows of these days also count the addresses that are active only before the first hour. Thus the active days of `1d` are one for each address and day of the address hourly rows of the time frame. `avgActiveDays` is then from 1 to 2.
- `minActiveDays` and `maxActiveDays` come from the same read of the address tables as `uniqueActive`: the read counts the distinct days of each address. For `All`, the all-time row does not have these values, and the API does not scan the address tables for all time, so they are NULL.
- For `All`, read the global row of `all_time_metrics`. Dagster calculates it from `address_all_time_metrics` and the daily rows after `aggregated_until` every 10 minutes, so the API does not have a second copy of that SQL.
- The current day is included. Its values are partial.
- Global values only. There are no dimensions.
- Cache the result for 60 seconds, the TTL of the current period of `stats.getTimeseries`. The result includes the current day, so the TTL of the closed periods does not apply.

## Web

### Addresses tab

Add an **Addresses** tab to the stats page, with a section page for each chart, the same as the other tabs.

**Cards**

| Card | Value | Bar |
|---|---|---|
| Total Addresses | `totalAddresses` of the all-time row. It does not depend on the time frame. A section page reads the last value of the timeseries, which is the same value. | |
| Unique Active Addresses | `uniqueActive`. The name is the glossary term. | Distribution: senders only, senders and receivers, receivers only. A sender or receiver card shows only its two parts. |
| New Addresses | `new` | |
| Avg. Active Addresses | The average of the active addresses in the closed periods of the chart | Range: the lowest and the highest period |
| Avg. Active Days | `avgActiveDays`. Hidden for `1d`, where it is from 1 to 2. | Range: `minActiveDays` and `maxActiveDays` |
| Active Rollups | `activeRollups` | |

The cards show the role of the role selector (see "Charts"), except Active Rollups.

- The senders and the receivers overlap, so the parts of the unique active bar are: senders only = addresses − receivers, both = senders + receivers − addresses, receivers only = addresses − senders.
- The overview shows Total, Unique Active (30D), New (30D), Avg. Active Days (30D) and Active Rollups. Its cards are for all time. For all time, the unique active and the new addresses are equal to the total addresses, and the lowest and the highest active days are NULL, so these three cards show the last 30 days and have "(30D)" in their names. The Unique Active (30D) card shows the average daily active addresses under its value, from a daily timeseries of the last 30 days.
- A section page shows only the cards of its chart, for the time frame of the URL:
  - Active Addresses: Unique Active Addresses, Avg. Active Addresses, Avg. Active Senders, Avg. Active Receivers (one card for each line of the chart), and Avg. Active Days. This page has no role selector.
  - Address Flow, for the selected role:
    - Unique Active, with a distribution bar of the new addresses and the returning addresses (`uniqueActive − new`).
    - Avg. New, Avg. Returning and Avg. Churned, each with a range bar.
    - Avg. Net Growth, with a range bar. The value can be negative.
    - New vs. Churned, with a distribution bar of the average new and the average churned addresses of one period. Its value is the average net growth.
  - Total Addresses: Total Addresses, Total Senders and Total Receivers. The role selector sets only the chart of this page.
  - New Senders and Receivers: New Senders and New Receivers.
  - Active Senders: Unique Active Senders and Avg. Active Senders.
  - Active Rollups: Active Rollups.
- The average cards of a section page use the periods of the chart, so they change with the time frame and the granularity. The dot of the range bar is the average, and the ends are the lowest and the highest period, with the period in the tooltip. The current period is not used. The churned and the net growth cards are hidden for hourly periods, which have no churned value.
- A category or rollup filter does not change the cards. They get the network-wide mark.
- A line has two bar cards at most, so that the legend of a distribution bar fits.

**Charts**

| Chart | Series |
|---|---|
| Active Addresses | Three lines: active senders, active receivers and active addresses |
| Address Flow | Stacked bars: new and returning. A bar under the axis: churned. A line: net growth (`new − churned`). |
| Total Addresses | A line: the total of the selected role |
| New Senders and Receivers | The current chart, moved from the Transactions tab, with the new labels |
| Active Senders | Stacked bars of `totalActiveSenders`: Rollup (the sum of the rollups) and Other. The chart does not show each rollup, because most rollups have one or a few senders. |
| Active Rollups | A line: `totalActiveRollups` |

- A role selector (Addresses, Senders, Receivers) controls the cards and the Address Flow and Total Addresses charts. The selector is in the header of these two charts. The default is Addresses. On a section page, the selector is kept in the URL, the same as the other chart filters. The overview keeps it in the state, and its links give it to the section pages.
- The Address Flow chart hides the churned bars at the hour level, and for the current period.
- The Address Flow chart shows the new addresses in light green, the returning addresses in green and the churned addresses in red.
- The charts use `ChartBase`. A chart that shows the series of the dimensions (the categories and the rollups) has the legend on the right: Active Senders. The other charts have the legend at the bottom.
- The current period is partial, the same as the other charts.

### Transactions tab

- Move the Total Unique Senders and Total Unique Receivers cards and the unique addresses chart to the Addresses tab. The cards show on the section page of the chart. On the overview, the New Addresses card and the role selector give these values.
- Rename them: "New Senders", "New Receivers", and "New Senders and Receivers".
- Remove the total from the tooltip of that chart. It can count an address two times.
- Keep the section page URL `total-unique-addresses`.

## Tests

- Dagster, with the expected values calculated in Python from `db-fixtures.json`, the same as the current tests:
  - all the new columns at each level, for each role
  - an address that sends and receives counts one time in active addresses
  - a self-sender is an active sender and is not an active receiver or a new receiver
  - an address that is a new sender and later a new receiver is a new address one time
  - new and total at the hour level, with activity on an earlier day
  - an hour reads the address hourly rows of the day before, also without the daily row of that day
  - a self-sender that later receives from another address is a new receiver
  - without all-time rows, the values are the same (the daily rows are read)
  - the category and rollup rows count only the new addresses that sent
  - churned at a boundary (the first day of a month, the first week of a year), NULL at the hour level and for the current period
  - a forked transaction does not make an address active or new
  - the category and rollup rows have only their three columns
  - an hour older than the retention keeps its address columns after a re-run
  - the all-time row includes the current day
  - a period with a global row and no address row has 0 active and new values, and keeps the totals
  - the new checks fail on wrong data
- API:
  - `getTimeseries` returns the new columns and fills the gaps of the total columns with the last value
  - `getAddressActivity`: an address that is active on many days counts one time, `avgActiveDays` for `7d` uses the daily rows, `avgActiveDays` for `1d` counts only the addresses of the hours of the time frame, `avgActiveDays` divides by `uniqueActive`, `new` adds up the network rows, the lowest and the highest active days for each role, their NULL values for `All` and for no active address, and the `All` case reads the all-time row
- Web: the Address Flow chart (the stack, the churned bar, the net line), the role selector, the bars of the cards, the average cards for the periods of the chart, and the hidden Avg. Active Days card for `1d`.

## Known limitations

- The hours older than 30 days at the time of the backfill have no address columns, and their `total_unique_*` values keep the old definition. Thus for those hours `total_unique_*` can be different from the values of the daily rows.
- A re-run of an old day does not update the new and total values of the later periods (see "Re-runs").
- Receivers have no rollup split.
- The new addresses of the category and rollup rows count only the senders, so they do not add up to the global row.

## Out of scope

- **Engaged addresses**: the addresses that are active on at least N days in a time frame. "Active" stays at one transaction.
- Active receivers by rollup. This needs a sender–receiver pair table.
- Unique active senders by rollup for a time frame (in `getAddressActivity`).
- Stickiness (`avg active days ÷ days in the time frame`).
- Cohort retention (the share of the new addresses of a month that are active in each later month).
- Removal of the `total_unique_*` names.

## Delivery

- Start from `origin/main`.
- Two PRs:
  1. The Prisma migration, the Dagster changes, the checks and `stats.getTimeseries` / `stats.getAddressActivity`. After the deploy, run the backfill.
  2. The Addresses tab and the Transactions tab changes.
- Changesets are `minor`. The changeset of PR 1 says that the values of `totalUniqueSenders` and `totalUniqueReceivers` change.
